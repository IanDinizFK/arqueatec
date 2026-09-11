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
import java.time.Clock;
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
