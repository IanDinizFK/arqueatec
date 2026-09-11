package br.com.arqueatec.backend.service;

import br.com.arqueatec.backend.domain.auditoria.AcaoAuditoria;
import br.com.arqueatec.backend.domain.auditoria.ResultadoAuditoria;
import br.com.arqueatec.backend.domain.colaborador.Colaborador;
import br.com.arqueatec.backend.domain.imagem.Imagem;
import br.com.arqueatec.backend.domain.noticia.EstadoEditorial;
import br.com.arqueatec.backend.exception.ColaboradorImagemConflitoException;
import br.com.arqueatec.backend.exception.ColaboradorImagemInvalidaException;
import br.com.arqueatec.backend.exception.ColaboradorPublicacaoInvalidaException;
import br.com.arqueatec.backend.exception.ColaboradorSlugConflictException;
import br.com.arqueatec.backend.exception.ColaboradorVersionConflictException;
import br.com.arqueatec.backend.exception.ResourceNotFoundException;
import br.com.arqueatec.backend.repository.ColaboradorRepository;
import br.com.arqueatec.backend.repository.ImagemRepository;
import jakarta.persistence.OptimisticLockException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.orm.ObjectOptimisticLockingFailureException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.util.Locale;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;

/** Orquestra o ciclo editorial, vínculos, lock otimista e auditoria de colaboradores. */
@Service
public class ColaboradorService {
	private static final String RECURSO = "colaborador";
	/*
	 * A auditoria registra somente nomes de campos operacionais. Dados do perfil
	 * (nome, biografia, credenciais e URL social) nunca entram no payload auditado.
	 */
	private static final Set<String> CAMPOS_CRIACAO = Set.of(
			"public_id", "slug", "imagem_id", "imagem_alt", "posicao_imagem",
			"publicacao_autorizada", "estado", "ordem");
	private static final Set<String> CAMPOS_ATUALIZACAO = Set.of(
			"slug", "imagem_id", "imagem_alt", "posicao_imagem", "publicacao_autorizada",
			"estado", "ordem");
	private static final Set<String> CAMPOS_PUBLICACAO = Set.of("estado", "publicacao_autorizada");
	private static final Set<String> CAMPOS_STATUS = Set.of("estado");
	private static final Set<String> CAMPOS_REMOCAO = Set.of("deleted_at", "deleted_by");

	private final ColaboradorRepository repository;
	private final ImagemRepository imagemRepository;
	private final AuditoriaService auditoriaService;
	private final Clock clock;

	public ColaboradorService(ColaboradorRepository repository, ImagemRepository imagemRepository,
			AuditoriaService auditoriaService, Clock clock) {
		this.repository = Objects.requireNonNull(repository, "repository");
		this.imagemRepository = Objects.requireNonNull(imagemRepository, "imagemRepository");
		this.auditoriaService = Objects.requireNonNull(auditoriaService, "auditoriaService");
		this.clock = Objects.requireNonNull(clock, "clock");
	}

	/** Cria colaborador administrativo com o estado definido pelo contrato. */
	@Transactional(rollbackFor = Exception.class)
	public Colaborador criar(String slug, String nome, String funcao, String credenciais,
			String biografia, UUID imagemPublicId, String imagemAlt, String posicaoImagem,
			String urlSocial, boolean publicacaoAutorizada, Integer ordem, EstadoEditorial estado,
			Long autorId) {
		Long autorSeguro = autorObrigatorio(autorId);
		String slugSeguro = slugSeguro(slug);
		if (repository.existsBySlugAndExcluidoEmIsNull(slugSeguro)) {
			throw new ColaboradorSlugConflictException();
		}
		EstadoEditorial estadoSeguro = estado == null ? EstadoEditorial.RASCUNHO : estado;
		Imagem imagem = resolverImagem(imagemPublicId);
		validarImagemAlt(imagemPublicId, imagemAlt);
		Colaborador colaborador = criarAgregado(slugSeguro, nome, funcao, credenciais, biografia, imagem,
				imagemAlt, posicaoImagem, urlSocial, publicacaoAutorizada, estadoSeguro,
				ordem == null ? 0 : ordem, autorSeguro);
		Colaborador persistido = salvar(colaborador, true);
		auditar(autorSeguro, persistido, AcaoAuditoria.CRIAR, CAMPOS_CRIACAO);
		return persistido;
	}

	/** Lista somente colaboradores publicados, autorizados e ativos. */
	@Transactional(readOnly = true)
	public Page<Colaborador> listarPublicas(String consulta, Pageable pageable) {
		return repository.buscarPublicas(filtro(consulta), Objects.requireNonNull(pageable, "pageable"));
	}

	@Transactional(readOnly = true)
	public Colaborador buscarPublica(String slug) {
		String slugSeguro = slugSeguro(slug);
		return repository.buscarPublicaPorSlug(slugSeguro)
				.orElseThrow(() -> new ResourceNotFoundException("Colaborador", slugSeguro));
	}

	@Transactional(readOnly = true)
	public Colaborador buscarPublica(UUID publicId) {
		UUID idSeguro = Objects.requireNonNull(publicId, "publicId");
		return repository.buscarPublicaPorPublicId(idSeguro)
				.orElseThrow(() -> new ResourceNotFoundException("Colaborador", idSeguro));
	}

	/** Lista o backoffice sem incluir exclusões lógicas por padrão. */
	@Transactional(readOnly = true)
	public Page<Colaborador> listarAdministrativas(EstadoEditorial estado, String consulta,
			Pageable pageable) {
		return repository.buscarAdministrativas(estado, filtro(consulta), false,
				Objects.requireNonNull(pageable, "pageable"));
	}

	@Transactional(readOnly = true)
	public Colaborador buscarAdministrativa(UUID publicId) {
		UUID idSeguro = Objects.requireNonNull(publicId, "publicId");
		return repository.findByPublicId(idSeguro)
				.orElseThrow(() -> new ResourceNotFoundException("Colaborador", idSeguro));
	}

	/** Atualiza o perfil completo somente quando a versão esperada ainda é a atual. */
	@Transactional(rollbackFor = Exception.class)
	public Colaborador atualizar(UUID publicId, Long versaoEsperada, String slug, String nome,
			String funcao, String credenciais, String biografia, UUID imagemPublicId, String imagemAlt,
			String posicaoImagem, String urlSocial, boolean publicacaoAutorizada, Integer ordem,
			EstadoEditorial estado, Long autorId) {
		Long autorSeguro = autorObrigatorio(autorId);
		Colaborador colaborador = buscarAdministrativa(publicId);
		verificarVersao(colaborador, versaoEsperada);
		String slugSeguro = slugSeguro(slug);
		if (repository.existsBySlugAndExcluidoEmIsNullAndPublicIdNot(slugSeguro,
				colaborador.getPublicId())) {
			throw new ColaboradorSlugConflictException();
		}
		EstadoEditorial estadoSeguro = estado == null ? colaborador.getEstado() : estado;
		Imagem imagem = resolverImagem(imagemPublicId);
		validarImagemAlt(imagemPublicId, imagemAlt);
		try {
			colaborador.atualizar(slugSeguro, nome, funcao, credenciais, biografia, imagem, imagemAlt,
					posicaoImagem, urlSocial, publicacaoAutorizada, estadoSeguro,
					ordem == null ? 0 : ordem, autorSeguro);
		} catch (IllegalArgumentException exception) {
			throw traduzirFalhaDeEstado(estadoSeguro, exception);
		}
		Colaborador persistido = salvar(colaborador, true);
		auditar(autorSeguro, persistido, AcaoAuditoria.ATUALIZAR, CAMPOS_ATUALIZACAO);
		return persistido;
	}

	/** Altera o estado editorial preservando o lock otimista. */
	@Transactional(rollbackFor = Exception.class)
	public Colaborador alterarEstado(UUID publicId, EstadoEditorial novoEstado,
			Long versaoEsperada, Long autorId) {
		Long autorSeguro = autorObrigatorio(autorId);
		EstadoEditorial estadoSeguro = Objects.requireNonNull(novoEstado, "estado");
		Colaborador colaborador = buscarAdministrativa(publicId);
		verificarVersao(colaborador, versaoEsperada);
		EstadoEditorial estadoAnterior = colaborador.getEstado();
		try {
			colaborador.definirEstado(estadoSeguro, autorSeguro);
		} catch (IllegalArgumentException exception) {
			throw traduzirFalhaDeEstado(estadoSeguro, exception);
		}
		Colaborador persistido = salvar(colaborador, false);
		AcaoAuditoria acao = estadoSeguro == EstadoEditorial.PUBLICADO
				? AcaoAuditoria.PUBLICAR : AcaoAuditoria.ALTERAR_STATUS;
		Set<String> campos = estadoAnterior == estadoSeguro ? CAMPOS_STATUS : CAMPOS_PUBLICACAO;
		auditar(autorSeguro, persistido, acao, campos);
		return persistido;
	}

	@Transactional(rollbackFor = Exception.class)
	public Colaborador publicar(UUID publicId, Long versaoEsperada, Long autorId) {
		return alterarEstado(publicId, EstadoEditorial.PUBLICADO, versaoEsperada, autorId);
	}

	@Transactional(rollbackFor = Exception.class)
	public Colaborador arquivar(UUID publicId, Long versaoEsperada, Long autorId) {
		return alterarEstado(publicId, EstadoEditorial.ARQUIVADO, versaoEsperada, autorId);
	}

	/** Exclusão lógica idempotente, com versão opcional para operações concorrentes. */
	@Transactional(rollbackFor = Exception.class)
	public void remover(UUID publicId, Long versaoEsperada, Long autorId) {
		Long autorSeguro = autorObrigatorio(autorId);
		Colaborador colaborador = buscarAdministrativa(publicId);
		if (versaoEsperada != null) {
			verificarVersao(colaborador, versaoEsperada);
		}
		if (!colaborador.isAtivo()) {
			return;
		}
		colaborador.excluir(autorSeguro, clock.instant());
		salvar(colaborador, false);
		auditar(autorSeguro, colaborador, AcaoAuditoria.REMOVER, CAMPOS_REMOCAO);
	}

	@Transactional(rollbackFor = Exception.class)
	public void remover(UUID publicId, Long autorId) {
		remover(publicId, null, autorId);
	}

	private Colaborador criarAgregado(String slug, String nome, String funcao, String credenciais,
			String biografia, Imagem imagem, String imagemAlt, String posicaoImagem, String urlSocial,
			boolean publicacaoAutorizada, EstadoEditorial estado, int ordem, Long autorId) {
		try {
			return Colaborador.criar(null, slug, nome, funcao, credenciais, biografia, imagem, imagemAlt,
					posicaoImagem, urlSocial, publicacaoAutorizada, estado, ordem, autorId);
		} catch (IllegalArgumentException exception) {
			throw traduzirFalhaDeEstado(estado, exception);
		}
	}

	private Imagem resolverImagem(UUID publicId) {
		if (publicId == null) return null;
		return imagemRepository.findByPublicIdAndExcluidoEmIsNull(publicId)
				.orElseThrow(ColaboradorImagemConflitoException::new);
	}

	private static void validarImagemAlt(UUID imagemPublicId, String imagemAlt) {
		boolean possuiAlt = imagemAlt != null && !imagemAlt.isBlank();
		if ((imagemPublicId == null && possuiAlt) || (imagemPublicId != null && !possuiAlt)) {
			throw new ColaboradorImagemInvalidaException();
		}
	}

	private Colaborador salvar(Colaborador colaborador, boolean podeSerSlug) {
		try {
			return repository.saveAndFlush(colaborador);
		} catch (ObjectOptimisticLockingFailureException | OptimisticLockException exception) {
			throw new ColaboradorVersionConflictException();
		} catch (DataIntegrityViolationException exception) {
			if (podeSerSlug) throw new ColaboradorSlugConflictException();
			throw exception;
		}
	}

	private static RuntimeException traduzirFalhaDeEstado(EstadoEditorial estado, IllegalArgumentException falha) {
		return estado == EstadoEditorial.PUBLICADO
				? new ColaboradorPublicacaoInvalidaException() : falha;
	}

	private void verificarVersao(Colaborador colaborador, Long esperada) {
		if (esperada == null || esperada < 0 || !Objects.equals(colaborador.getVersao(), esperada)) {
			throw new ColaboradorVersionConflictException();
		}
	}

	private void auditar(Long autorId, Colaborador colaborador, AcaoAuditoria acao,
			Set<String> campos) {
		auditoriaService.registrar(autorId, RECURSO, colaborador.getId(), acao,
				ResultadoAuditoria.SUCESSO, campos);
	}

	private static Long autorObrigatorio(Long autorId) {
		return Objects.requireNonNull(autorId, "autorId");
	}

	private static String slugSeguro(String slug) {
		return Objects.requireNonNull(slug, "slug").trim().toLowerCase(Locale.ROOT);
	}

	private static String filtro(String valor) {
		return valor == null || valor.isBlank() ? null : valor.trim();
	}
}
