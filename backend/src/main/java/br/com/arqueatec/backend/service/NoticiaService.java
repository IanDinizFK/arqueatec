package br.com.arqueatec.backend.service;

import br.com.arqueatec.backend.domain.auditoria.AcaoAuditoria;
import br.com.arqueatec.backend.domain.auditoria.ResultadoAuditoria;
import br.com.arqueatec.backend.domain.imagem.Imagem;
import br.com.arqueatec.backend.domain.noticia.EstadoEditorial;
import br.com.arqueatec.backend.domain.noticia.FormatoConteudo;
import br.com.arqueatec.backend.domain.noticia.Noticia;
import br.com.arqueatec.backend.exception.NoticiaEstadoInvalidoException;
import br.com.arqueatec.backend.exception.NoticiaImagemConflitoException;
import br.com.arqueatec.backend.exception.NoticiaImagemInvalidaException;
import br.com.arqueatec.backend.exception.NoticiaSlugConflictException;
import br.com.arqueatec.backend.exception.NoticiaVersionConflictException;
import br.com.arqueatec.backend.exception.ResourceNotFoundException;
import br.com.arqueatec.backend.repository.ImagemRepository;
import br.com.arqueatec.backend.repository.NoticiaRepository;
import br.com.arqueatec.backend.service.noticia.DocumentoEditorialValidator;
import jakarta.persistence.OptimisticLockException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.orm.ObjectOptimisticLockingFailureException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Locale;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;

/** Orquestra o ciclo editorial, vínculos, lock otimista e auditoria de notícias. */
@Service
public class NoticiaService {
	private static final String RECURSO = "noticia";
	private static final Set<String> CAMPOS_CRIACAO = Set.of(
			"public_id", "slug", "tag", "titulo", "resumo", "conteudo", "formato_conteudo", "data_publicacao",
			"imagem_id", "imagem_alt", "destino", "estado", "ordem", "contexto_publicacao");
	private static final Set<String> CAMPOS_ATUALIZACAO = Set.of(
			"slug", "tag", "titulo", "resumo", "conteudo", "formato_conteudo", "data_publicacao", "imagem_id",
			"imagem_alt", "destino", "estado", "ordem", "contexto_publicacao");
	private static final Set<String> CAMPOS_PUBLICACAO = Set.of("estado", "data_publicacao");
	private static final Set<String> CAMPOS_STATUS = Set.of("estado");
	private static final Set<String> CAMPOS_REMOCAO = Set.of("deleted_at", "deleted_by");

	private final NoticiaRepository repository;
	private final ImagemRepository imagemRepository;
	private final AuditoriaService auditoriaService;
	private final DocumentoEditorialValidator documentoValidator;
	private final Clock clock;

	@Autowired
	public NoticiaService(NoticiaRepository repository, ImagemRepository imagemRepository,
			AuditoriaService auditoriaService, DocumentoEditorialValidator documentoValidator, Clock clock) {
		this.repository = Objects.requireNonNull(repository, "repository");
		this.imagemRepository = Objects.requireNonNull(imagemRepository, "imagemRepository");
		this.auditoriaService = Objects.requireNonNull(auditoriaService, "auditoriaService");
		this.documentoValidator = Objects.requireNonNull(documentoValidator, "documentoValidator");
		this.clock = Objects.requireNonNull(clock, "clock");
	}

	/** Mantido para os testes e chamadores anteriores à spec 026. */
	public NoticiaService(NoticiaRepository repository, ImagemRepository imagemRepository,
			AuditoriaService auditoriaService, Clock clock) {
		this(repository, imagemRepository, auditoriaService, DocumentoEditorialValidator.semMetricas(), clock);
	}

	/** Cria notícia em texto puro (contrato anterior à spec 026). */
	@Transactional(rollbackFor = Exception.class)
	public Noticia criar(String slug, String tag, String titulo, String resumo, String conteudo,
			Instant dataPublicacao, UUID imagemPublicId, String imagemAlt, String destino,
			Integer ordem, EstadoEditorial estado, Long autorId) {
		return criar(slug, tag, titulo, resumo, conteudo, FormatoConteudo.TEXTO, dataPublicacao, imagemPublicId,
				imagemAlt, destino, ordem, estado, autorId);
	}

	/** Cria notícia administrativa com estado inicial e formato do corpo definidos pelo contrato. */
	@Transactional(rollbackFor = Exception.class)
	public Noticia criar(String slug, String tag, String titulo, String resumo, String conteudo,
			FormatoConteudo formato, Instant dataPublicacao, UUID imagemPublicId, String imagemAlt, String destino,
			Integer ordem, EstadoEditorial estado, Long autorId) {
		return criar(slug, tag, titulo, resumo, conteudo, formato, dataPublicacao, imagemPublicId, imagemAlt,
				destino, ordem, estado, autorId, null);
	}

	@Transactional(rollbackFor = Exception.class)
	public Noticia criar(String slug, String tag, String titulo, String resumo, String conteudo,
			FormatoConteudo formato, Instant dataPublicacao, UUID imagemPublicId, String imagemAlt, String destino,
			Integer ordem, EstadoEditorial estado, Long autorId, String contextoPublicacao) {
		Long autorSeguro = autorObrigatorio(autorId);
		FormatoConteudo formatoSeguro = formato == null ? FormatoConteudo.TEXTO : formato;
		String slugSeguro = slugSeguro(slug);
		if (repository.existsBySlugAndExcluidoEmIsNull(slugSeguro)) {
			throw new NoticiaSlugConflictException();
		}
		List<Imagem> imagensCorpo = resolverConteudo(conteudo, formatoSeguro);
		Instant agora = clock.instant();
		EstadoEditorial estadoSeguro = estado == null ? EstadoEditorial.RASCUNHO : estado;
		Imagem imagem = resolverImagem(imagemPublicId);
		validarImagemAlt(imagemPublicId, imagemAlt);
		Instant dataSegura = validarData(dataPublicacao, estadoSeguro, agora);
		Noticia noticia = Noticia.criar(null, slugSeguro, tag, titulo, resumo, conteudo, dataSegura,
				imagem, imagemAlt, destino, estadoSeguro, ordem == null ? 0 : ordem, autorSeguro);
		noticia.definirContextoPublicacao(contextoPublicacao);
		noticia.definirFormatoConteudo(formatoSeguro, imagensCorpo);
		Noticia persistida = salvar(noticia, true);
		auditar(autorSeguro, persistida, AcaoAuditoria.CRIAR, CAMPOS_CRIACAO);
		return persistida;
	}

	/** Lista somente notícias publicáveis no instante fornecido pelo relógio do serviço. */
	@Transactional(readOnly = true)
	public Page<Noticia> listarPublicas(String consulta, String tag, Pageable pageable) {
		return repository.buscarPublicas(clock.instant(), filtro(consulta), filtro(tag),
				Objects.requireNonNull(pageable, "pageable"));
	}

	@Transactional(readOnly = true)
	public Noticia buscarPublica(String slug) {
		String slugSeguro = slugSeguro(slug);
		return repository.buscarPublicaPorSlug(slugSeguro, clock.instant())
				.orElseThrow(() -> new ResourceNotFoundException("Notícia", slugSeguro));
	}

	@Transactional(readOnly = true)
	public Noticia buscarPublica(UUID publicId) {
		UUID idSeguro = Objects.requireNonNull(publicId, "publicId");
		return repository.buscarPublicaPorPublicId(idSeguro, clock.instant())
				.orElseThrow(() -> new ResourceNotFoundException("Notícia", idSeguro));
	}

	/** Lista o backoffice sem incluir exclusões lógicas por padrão. */
	@Transactional(readOnly = true)
	public Page<Noticia> listarAdministrativas(EstadoEditorial estado, String consulta, String tag,
			Pageable pageable) {
		return repository.buscarAdministrativas(estado, filtro(consulta), filtro(tag), false,
				Objects.requireNonNull(pageable, "pageable"));
	}

	@Transactional(readOnly = true)
	public Noticia buscarAdministrativa(UUID publicId) {
		UUID idSeguro = Objects.requireNonNull(publicId, "publicId");
		return repository.findByPublicId(idSeguro)
				.orElseThrow(() -> new ResourceNotFoundException("Notícia", idSeguro));
	}

	/** Atualiza notícia em texto puro (contrato anterior à spec 026). */
	@Transactional(rollbackFor = Exception.class)
	public Noticia atualizar(UUID publicId, Long versaoEsperada, String slug, String tag,
			String titulo, String resumo, String conteudo, Instant dataPublicacao,
			UUID imagemPublicId, String imagemAlt, String destino, Integer ordem,
			EstadoEditorial estado, Long autorId) {
		return atualizar(publicId, versaoEsperada, slug, tag, titulo, resumo, conteudo, null,
				dataPublicacao, imagemPublicId, imagemAlt, destino, ordem, estado, autorId);
	}

	/** Atualiza os campos completos somente quando a versão esperada ainda é a atual. */
	@Transactional(rollbackFor = Exception.class)
	public Noticia atualizar(UUID publicId, Long versaoEsperada, String slug, String tag,
			String titulo, String resumo, String conteudo, FormatoConteudo formato, Instant dataPublicacao,
			UUID imagemPublicId, String imagemAlt, String destino, Integer ordem,
			EstadoEditorial estado, Long autorId) {
		return atualizar(publicId, versaoEsperada, slug, tag, titulo, resumo, conteudo, formato, dataPublicacao,
				imagemPublicId, imagemAlt, destino, ordem, estado, autorId, null);
	}

	@Transactional(rollbackFor = Exception.class)
	public Noticia atualizar(UUID publicId, Long versaoEsperada, String slug, String tag,
			String titulo, String resumo, String conteudo, FormatoConteudo formato, Instant dataPublicacao,
			UUID imagemPublicId, String imagemAlt, String destino, Integer ordem,
			EstadoEditorial estado, Long autorId, String contextoPublicacao) {
		Long autorSeguro = autorObrigatorio(autorId);
		Noticia noticia = buscarAdministrativa(publicId);
		// Formato omitido na atualização mantém o atual (review N-026-1).
		FormatoConteudo formatoSeguro = formato == null ? noticia.getFormatoConteudo() : formato;
		verificarVersao(noticia, versaoEsperada);
		String slugSeguro = slugSeguro(slug);
		if (repository.existsBySlugAndExcluidoEmIsNullAndPublicIdNot(slugSeguro, noticia.getPublicId())) {
			throw new NoticiaSlugConflictException();
		}
		Instant agora = clock.instant();
		EstadoEditorial estadoSeguro = estado == null ? noticia.getEstado() : estado;
		Imagem imagem = resolverImagem(imagemPublicId);
		validarImagemAlt(imagemPublicId, imagemAlt);
		Instant dataSegura = dataDeAtualizacao(noticia, dataPublicacao, estadoSeguro, agora);
		List<Imagem> imagensCorpo = resolverConteudo(conteudo, formatoSeguro);
		noticia.atualizar(slugSeguro, tag, titulo, resumo, conteudo, dataSegura, imagem, imagemAlt,
				destino, estadoSeguro, ordem == null ? 0 : ordem, autorSeguro, agora);
		if (contextoPublicacao != null) noticia.definirContextoPublicacao(contextoPublicacao);
		noticia.definirFormatoConteudo(formatoSeguro, imagensCorpo);
		Noticia persistida = salvar(noticia, true);
		auditar(autorSeguro, persistida, AcaoAuditoria.ATUALIZAR, CAMPOS_ATUALIZACAO);
		return persistida;
	}

	/** Altera o estado editorial preservando o lock otimista. */
	@Transactional(rollbackFor = Exception.class)
	public Noticia alterarEstado(UUID publicId, EstadoEditorial novoEstado, Long versaoEsperada,
			Long autorId) {
		Long autorSeguro = autorObrigatorio(autorId);
		EstadoEditorial estadoSeguro = Objects.requireNonNull(novoEstado, "estado");
		Noticia noticia = buscarAdministrativa(publicId);
		verificarVersao(noticia, versaoEsperada);
		EstadoEditorial estadoAnterior = noticia.getEstado();
		Instant agora = clock.instant();
		try {
			noticia.definirEstado(estadoSeguro, agora, autorSeguro);
		} catch (IllegalArgumentException exception) {
			throw new NoticiaEstadoInvalidoException();
		}
		Noticia persistida = salvar(noticia, false);
		AcaoAuditoria acao = estadoSeguro == EstadoEditorial.PUBLICADO
				? AcaoAuditoria.PUBLICAR : AcaoAuditoria.ALTERAR_STATUS;
		Set<String> campos = estadoAnterior == estadoSeguro ? CAMPOS_STATUS : CAMPOS_PUBLICACAO;
		auditar(autorSeguro, persistida, acao, campos);
		return persistida;
	}

	@Transactional(rollbackFor = Exception.class)
	public Noticia publicar(UUID publicId, Long versaoEsperada, Long autorId) {
		return alterarEstado(publicId, EstadoEditorial.PUBLICADO, versaoEsperada, autorId);
	}

	@Transactional(rollbackFor = Exception.class)
	public Noticia arquivar(UUID publicId, Long versaoEsperada, Long autorId) {
		return alterarEstado(publicId, EstadoEditorial.ARQUIVADO, versaoEsperada, autorId);
	}

	/** Exclusão lógica idempotente, com versão opcional para operações concorrentes. */
	@Transactional(rollbackFor = Exception.class)
	public void remover(UUID publicId, Long versaoEsperada, Long autorId) {
		Long autorSeguro = autorObrigatorio(autorId);
		Noticia noticia = buscarAdministrativa(publicId);
		if (versaoEsperada != null) verificarVersao(noticia, versaoEsperada);
		if (!noticia.isAtiva()) return;
		noticia.excluir(autorSeguro, clock.instant());
		salvar(noticia, false);
		auditar(autorSeguro, noticia, AcaoAuditoria.REMOVER, CAMPOS_REMOCAO);
	}

	@Transactional(rollbackFor = Exception.class)
	public void remover(UUID publicId, Long autorId) {
		remover(publicId, null, autorId);
	}

	/**
	 * Valida o documento editorial (spec 026) e resolve as imagens das figuras na ordem do corpo.
	 * Texto puro não possui figuras.
	 */
	private List<Imagem> resolverConteudo(String conteudo, FormatoConteudo formato) {
		if (formato != FormatoConteudo.DOCUMENTO_V1) {
			return List.of();
		}
		DocumentoEditorialValidator.ResultadoValidacao resultado = documentoValidator.validar(conteudo);
		Map<UUID, Imagem> cache = new HashMap<>();
		List<Imagem> imagens = new ArrayList<>();
		for (UUID publicId : resultado.imagensFiguras()) {
			imagens.add(cache.computeIfAbsent(publicId, this::resolverImagem));
		}
		return imagens;
	}

	private Imagem resolverImagem(UUID publicId) {
		if (publicId == null) return null;
		return imagemRepository.findByPublicIdAndExcluidoEmIsNull(publicId)
				.orElseThrow(NoticiaImagemConflitoException::new);
	}

	private static void validarImagemAlt(UUID imagemPublicId, String imagemAlt) {
		boolean possuiAlt = imagemAlt != null && !imagemAlt.isBlank();
		if ((imagemPublicId == null && possuiAlt) || (imagemPublicId != null && !possuiAlt)) {
			throw new NoticiaImagemInvalidaException();
		}
	}

	private static Instant validarData(Instant data, EstadoEditorial estado, Instant agora) {
		if (data != null && data.isAfter(agora)) throw new NoticiaEstadoInvalidoException();
		if (estado == EstadoEditorial.PUBLICADO && data == null) return agora;
		return data;
	}

	private static Instant dataDeAtualizacao(Noticia noticia, Instant data, EstadoEditorial estado,
			Instant agora) {
		if (data == null && estado == EstadoEditorial.PUBLICADO && noticia.getPublicacao() != null) {
			return noticia.getPublicacao();
		}
		return validarData(data, estado, agora);
	}

	private Noticia salvar(Noticia noticia, boolean podeSerSlug) {
		try {
			return repository.saveAndFlush(noticia);
		} catch (ObjectOptimisticLockingFailureException | OptimisticLockException exception) {
			throw new NoticiaVersionConflictException();
		} catch (DataIntegrityViolationException exception) {
			if (podeSerSlug) throw new NoticiaSlugConflictException();
			throw exception;
		}
	}

	private void verificarVersao(Noticia noticia, Long esperada) {
		if (esperada == null || esperada < 0 || !Objects.equals(noticia.getVersao(), esperada)) {
			throw new NoticiaVersionConflictException();
		}
	}

	private void auditar(Long autorId, Noticia noticia, AcaoAuditoria acao, Set<String> campos) {
		auditoriaService.registrar(autorId, RECURSO, noticia.getId(), acao, ResultadoAuditoria.SUCESSO, campos);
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
