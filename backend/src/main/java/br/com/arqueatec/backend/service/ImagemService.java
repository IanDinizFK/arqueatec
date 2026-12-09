package br.com.arqueatec.backend.service;

import br.com.arqueatec.backend.domain.auditoria.AcaoAuditoria;
import br.com.arqueatec.backend.domain.auditoria.ResultadoAuditoria;
import br.com.arqueatec.backend.domain.imagem.Imagem;
import br.com.arqueatec.backend.exception.ImageInUseException;
import br.com.arqueatec.backend.exception.ResourceNotFoundException;
import br.com.arqueatec.backend.repository.ImagemRepository;
import br.com.arqueatec.backend.observability.OperationalMetrics;
import br.com.arqueatec.backend.storage.ImageStorage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.io.FileNotFoundException;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.FileAlreadyExistsException;
import java.nio.file.NoSuchFileException;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Clock;
import java.util.HexFormat;
import java.util.List;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;

/** Orquestra validação, storage, persistência, auditoria e exclusão lógica de imagens. */
@Service
public class ImagemService {
	private static final Logger log = LoggerFactory.getLogger(ImagemService.class);
	private static final String RECURSO = "imagem";
	private static final Set<String> CAMPOS_CRIACAO = Set.of(
			"public_id", "content_type", "tamanho_bytes", "largura", "altura", "sha256");
	private static final Set<String> CAMPOS_REMOCAO = Set.of("deleted_at", "deleted_by");

	private final ImagemRepository repository;
	private final ImageContentValidator contentValidator;
	private final ImageStorage storage;
	private final List<ImagemVinculoAtivoChecker> vinculoCheckers;
	private final AuditoriaService auditoriaService;
	private final OperationalMetrics metrics;
	private final Clock clock;

	public ImagemService(ImagemRepository repository, ImageContentValidator contentValidator,
			ImageStorage storage, List<ImagemVinculoAtivoChecker> vinculoCheckers,
			AuditoriaService auditoriaService, OperationalMetrics metrics, Clock clock) {
		this.repository = Objects.requireNonNull(repository, "repository");
		this.contentValidator = Objects.requireNonNull(contentValidator, "contentValidator");
		this.storage = Objects.requireNonNull(storage, "storage");
		this.vinculoCheckers = vinculoCheckers == null ? List.of() : vinculoCheckers.stream()
				.filter(Objects::nonNull)
				.toList();
		this.auditoriaService = Objects.requireNonNull(auditoriaService, "auditoriaService");
		this.metrics = Objects.requireNonNull(metrics, "metrics");
		this.clock = Objects.requireNonNull(clock, "clock");
	}

	/**
	 * Valida e armazena uma imagem administrativa dentro de uma transação compensável.
	 *
	 * @param arquivo bytes recebidos; o chamador permanece responsável por fechá-lo
	 * @param autorId usuário administrativo que iniciou a operação
	 * @return metadados persistidos da imagem
	 * @throws IOException quando a leitura ou o storage falhar
	 */
	@Transactional(rollbackFor = Exception.class)
	public Imagem armazenar(InputStream arquivo, Long autorId) throws IOException {
		Objects.requireNonNull(arquivo, "arquivo");
		Objects.requireNonNull(autorId, "autorId");

		ImageContentValidator.ValidatedImage validada;
		try {
			validada = contentValidator.validate(arquivo);
		} catch (IOException | RuntimeException exception) {
			metrics.imageUploadRejected();
			throw exception;
		}
		UUID publicId = UUID.randomUUID();
		String storageKey = null;
		ImageStorage.PreparedImage prepared = null;
		boolean promotionAttempted = false;
		try {
			storageKey = Objects.requireNonNull(
					storage.generateStorageKey(publicId, validada.extension()), "storageKey");
			try (InputStream bytes = validada.openStream()) {
				prepared = storage.writeTemporary(storageKey, bytes);
			}
			if (!storageKey.equals(prepared.storageKey())) {
				throw new IllegalStateException("Preparação de armazenamento inconsistente");
			}

			Imagem imagem = Imagem.criar(publicId, storageKey, validada.contentType(), validada.sizeBytes(),
					validada.width(), validada.height(), validada.sha256(), autorId);
			Imagem persistida = repository.saveAndFlush(imagem);
			promotionAttempted = true;
			storage.promote(prepared);
			registrarLimpezaNoRollback(storageKey);
			auditoriaService.registrar(autorId, RECURSO, persistida.getId(), AcaoAuditoria.CRIAR,
					ResultadoAuditoria.SUCESSO, CAMPOS_CRIACAO);
			metrics.imageUploadAccepted(validada.sizeBytes());
			return persistida;
		} catch (IOException | RuntimeException exception) {
			metrics.imageUploadRejected();
			compensar(storageKey, prepared, exception, promotionAttempted);
			throw exception;
		}
	}

	/**
	 * Importa idempotentemente uma imagem de sistema (seed) com {@code publicId} fixo, usando a mesma
	 * validação e o mesmo storage do upload administrativo, com autoria nula e sem auditoria.
	 * Se a imagem já existir, nada é recriado; apenas o arquivo é rematerializado quando estiver ausente.
	 *
	 * @param publicId identificador público determinístico da imagem
	 * @param arquivo bytes de origem; o chamador permanece responsável por fechá-lo
	 * @param nomeOrigem nome do recurso de origem, usado somente em diagnóstico
	 * @return metadados persistidos (novos ou já existentes)
	 * @throws IOException quando a leitura ou o storage falhar
	 */
	@Transactional(rollbackFor = Exception.class)
	public Imagem importarSistema(UUID publicId, InputStream arquivo, String nomeOrigem) throws IOException {
		Objects.requireNonNull(publicId, "publicId");
		Objects.requireNonNull(arquivo, "arquivo");
		Objects.requireNonNull(nomeOrigem, "nomeOrigem");

		Imagem existente = repository.findByPublicId(publicId).orElse(null);
		if (existente != null) {
			if (!existente.isAtiva()) {
				throw new IllegalStateException("Imagem de sistema removida logicamente");
			}
			if (!arquivoExiste(existente.getStorageKey())) {
				rematerializarArquivo(existente, contentValidator.validate(arquivo));
				log.info("Arquivo de imagem de sistema rematerializado: origem={}", nomeOrigem);
			}
			return existente;
		}

		ImageContentValidator.ValidatedImage validada = contentValidator.validate(arquivo);
		String storageKey = null;
		ImageStorage.PreparedImage prepared = null;
		boolean promotionAttempted = false;
		try {
			storageKey = Objects.requireNonNull(
					storage.generateStorageKey(publicId, validada.extension()), "storageKey");
			// Arquivo órfão (sem registro) só é adotado se for idêntico; nunca é sobrescrito.
			boolean adotarArquivo = arquivoExiste(storageKey);
			if (adotarArquivo) {
				if (!validada.sha256().equals(sha256Armazenado(storageKey))) {
					throw new IllegalStateException("Arquivo órfão de imagem de sistema diverge do conteúdo esperado");
				}
			} else {
				try (InputStream bytes = validada.openStream()) {
					prepared = storage.writeTemporary(storageKey, bytes);
				}
				if (!storageKey.equals(prepared.storageKey())) {
					throw new IllegalStateException("Preparação de armazenamento inconsistente");
				}
			}
			Imagem imagem = Imagem.criar(publicId, storageKey, validada.contentType(), validada.sizeBytes(),
					validada.width(), validada.height(), validada.sha256(), null);
			Imagem persistida = repository.saveAndFlush(imagem);
			if (prepared != null) {
				promotionAttempted = true;
				storage.promote(prepared);
				registrarLimpezaNoRollback(storageKey);
			}
			return persistida;
		} catch (IOException | RuntimeException exception) {
			compensar(storageKey, prepared, exception, promotionAttempted);
			throw exception;
		}
	}

	private String sha256Armazenado(String storageKey) throws IOException {
		try (InputStream bytes = storage.read(storageKey)) {
			MessageDigest digest = MessageDigest.getInstance("SHA-256");
			byte[] buffer = new byte[8192];
			int lidos;
			while ((lidos = bytes.read(buffer)) != -1) {
				digest.update(buffer, 0, lidos);
			}
			return HexFormat.of().formatHex(digest.digest());
		} catch (NoSuchAlgorithmException exception) {
			throw new IllegalStateException("SHA-256 não disponível na JVM", exception);
		}
	}

	private boolean arquivoExiste(String storageKey) throws IOException {
		try (InputStream ignored = storage.read(storageKey)) {
			return true;
		} catch (NoSuchFileException | FileNotFoundException exception) {
			return false;
		}
	}

	private void rematerializarArquivo(Imagem imagem, ImageContentValidator.ValidatedImage validada)
			throws IOException {
		if (!imagem.getContentType().equals(validada.contentType())) {
			throw new IllegalStateException("Tipo da imagem de sistema divergente do registro");
		}
		ImageStorage.PreparedImage prepared;
		try (InputStream bytes = validada.openStream()) {
			prepared = storage.writeTemporary(imagem.getStorageKey(), bytes);
		}
		try {
			storage.promote(prepared);
		} catch (IOException | RuntimeException exception) {
			try {
				storage.discard(prepared);
			} catch (IOException cleanupFailure) {
				exception.addSuppressed(cleanupFailure);
			}
			throw exception;
		}
	}

	/** Busca metadados administrativos, incluindo imagens logicamente excluídas. */
	@Transactional(readOnly = true)
	public Imagem buscarAdministrativa(UUID publicId) {
		return repository.findByPublicId(Objects.requireNonNull(publicId, "publicId"))
				.orElseThrow(() -> new ResourceNotFoundException("Imagem", publicId));
	}

	/** Busca bytes/metadados somente quando a imagem ainda está ativa. */
	@Transactional(readOnly = true)
	public Imagem buscarPublica(UUID publicId) {
		return repository.findByPublicIdAndExcluidoEmIsNull(Objects.requireNonNull(publicId, "publicId"))
				.orElseThrow(() -> new ResourceNotFoundException("Imagem", publicId));
	}

	/** Abre o conteúdo somente depois de confirmar que a imagem ainda está ativa. */
	@Transactional(readOnly = true)
	public ImagemConteudo abrirConteudoPublico(UUID publicId) throws IOException {
		UUID safePublicId = Objects.requireNonNull(publicId, "publicId");
		Imagem imagem = buscarPublica(safePublicId);
		try {
			return new ImagemConteudo(imagem, storage.read(imagem.getStorageKey()));
		} catch (NoSuchFileException | FileNotFoundException exception) {
			metrics.imageFileMissing();
			throw new ResourceNotFoundException("Imagem", safePublicId);
		}
	}

	/** Remove logicamente uma imagem, impedindo a remoção enquanto houver vínculo ativo. */
	@Transactional(rollbackFor = Exception.class)
	public void remover(UUID publicId, Long autorId) {
		Objects.requireNonNull(publicId, "publicId");
		Objects.requireNonNull(autorId, "autorId");
		Imagem imagem = buscarAdministrativa(publicId);
		if (!imagem.isAtiva()) {
			return;
		}
		if (vinculoCheckers.stream().anyMatch(checker -> checker.possuiVinculoAtivo(imagem.getId()))) {
			throw new ImageInUseException();
		}
		imagem.excluir(autorId, clock.instant());
		repository.saveAndFlush(imagem);
		auditoriaService.registrar(autorId, RECURSO, imagem.getId(), AcaoAuditoria.REMOVER,
				ResultadoAuditoria.SUCESSO, CAMPOS_REMOCAO);
	}

	private void registrarLimpezaNoRollback(String storageKey) {
		if (!TransactionSynchronizationManager.isSynchronizationActive()) {
			return;
		}
		String safeStorageKey = Objects.requireNonNull(storageKey, "storageKey");
		TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
			@Override
			public void afterCompletion(int status) {
				if (status != STATUS_COMMITTED) {
					limparArquivoAposRollback(safeStorageKey);
				}
			}
		});
	}

	private void limparArquivoAposRollback(String storageKey) {
		try {
			storage.delete(storageKey);
		} catch (IOException exception) {
			log.error("Falha ao compensar imagem após rollback: tipo={}", exception.getClass().getName());
		}
	}

	private void compensar(String storageKey, ImageStorage.PreparedImage prepared, Throwable failure,
			boolean promotionAttempted) {
		if (prepared != null) {
			try {
				storage.discard(prepared);
			} catch (IOException cleanupFailure) {
				failure.addSuppressed(cleanupFailure);
			}
		}
		if (promotionAttempted && storageKey != null && !(failure instanceof FileAlreadyExistsException)) {
			try {
				storage.delete(storageKey);
			} catch (IOException cleanupFailure) {
				failure.addSuppressed(cleanupFailure);
			}
		}
	}

	/** Conteúdo público e seus metadados; o MVC fecha o stream depois da resposta. */
	public record ImagemConteudo(Imagem imagem, InputStream stream) {
		public ImagemConteudo {
			Objects.requireNonNull(imagem, "imagem");
			Objects.requireNonNull(stream, "stream");
		}
	}
}
