package br.com.arqueatec.backend.repository;

import br.com.arqueatec.backend.config.PostgresIntegrationTest;
import br.com.arqueatec.backend.domain.auth.Usuario;
import br.com.arqueatec.backend.domain.noticia.EstadoEditorial;
import br.com.arqueatec.backend.domain.noticia.Noticia;
import br.com.arqueatec.backend.observability.CorrelationIdFilter;
import br.com.arqueatec.backend.service.NoticiaService;
import jakarta.servlet.FilterChain;
import jakarta.persistence.OptimisticLockException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.Instant;
import java.sql.Timestamp;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicReference;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.catchThrowable;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** Evidências PostgreSQL de visibilidade, unicidade parcial, lock otimista e auditoria. */
@SpringBootTest
@ActiveProfiles("test")
class NoticiaPersistenceIT extends PostgresIntegrationTest {
	private static final Instant AGORA = Instant.parse("2026-09-08T15:00:00Z");
	private static final Instant PASSADO = Instant.parse("2026-09-08T14:00:00Z");

	@Autowired
	private NoticiaRepository repository;

	@Autowired
	private NoticiaService service;

	@Autowired
	private UsuarioRepository usuarioRepository;

	@Autowired
	private JdbcTemplate jdbcTemplate;

	@Autowired
	private PlatformTransactionManager transactionManager;

	@Autowired
	private CorrelationIdFilter correlationIdFilter;

	@BeforeEach
	void limparNoticiasEAuditorias() {
		jdbcTemplate.update("delete from tb_auditorias where ds_recurso = 'noticia'");
		jdbcTemplate.update("delete from tb_noticias");
	}

	@Test
	void deveListarSomentePublicadasAtivasENaoFuturas() {
		Noticia publicada = persistir("publicada-agora", EstadoEditorial.PUBLICADO, PASSADO, null);
		Noticia rascunho = persistir("rascunho", EstadoEditorial.RASCUNHO, null, null);
		Noticia arquivada = persistir("arquivada", EstadoEditorial.ARQUIVADO, PASSADO, null);
		Noticia futura = persistir("publicacao-futura", EstadoEditorial.PUBLICADO, PASSADO, null);
		Noticia excluida = persistir("publicada-excluida", EstadoEditorial.PUBLICADO, PASSADO, null);
		jdbcTemplate.update("update tb_noticias set dt_publicacao = ? where id_noticia = ?",
				Timestamp.from(AGORA.plusSeconds(60)), futura.getId());
		jdbcTemplate.update("update tb_noticias set deleted_at = ? where id_noticia = ?",
				Timestamp.from(AGORA), excluida.getId());

		Page<Noticia> pagina = repository.buscarPublicas(AGORA, null, null,
				PageRequest.of(0, 20, Sort.by(Sort.Direction.DESC, "publicacao")));

		assertThat(pagina.getContent()).extracting(Noticia::getSlug)
				.containsExactly(publicada.getSlug())
				.doesNotContain(rascunho.getSlug(), arquivada.getSlug(), futura.getSlug(), excluida.getSlug());
	}

	@Test
	void deveAplicarIndiceParcialDeSlugApenasParaNoticiasAtivas() {
		String indexDefinition = jdbcTemplate.queryForObject(
				"select indexdef from pg_indexes where tablename = 'tb_noticias' and indexname = 'uq_noticias_slug_ativo'",
				String.class);
		assertThat(indexDefinition).isNotNull().containsIgnoringCase("where").containsIgnoringCase("deleted_at");

		Noticia ativa = persistir("slug-reutilizavel", EstadoEditorial.RASCUNHO, null, null);
		Noticia duplicada = Noticia.criar(UUID.randomUUID(), "slug-reutilizavel", "tag", "Título 2",
				"Resumo 2", "Conteúdo 2", null, null, null, null, EstadoEditorial.RASCUNHO, 0, null);
		assertThatThrownBy(() -> repository.saveAndFlush(duplicada))
				.isInstanceOf(DataIntegrityViolationException.class);

		jdbcTemplate.update("update tb_noticias set deleted_at = ? where id_noticia = ?",
				Timestamp.from(AGORA), ativa.getId());
		assertThat(repository.saveAndFlush(duplicada).getSlug()).isEqualTo("slug-reutilizavel");
	}

	@Test
	void deveRecusarAtualizacaoComVersaoConcorrenteSemSobrescreverVersaoRecente() {
		Long autorId = criarUsuario();
		Noticia original = persistir("lock-otimista", EstadoEditorial.RASCUNHO, null, autorId);
		TransactionTemplate transacao = new TransactionTemplate(transactionManager);
		Noticia primeiraLeitura = transacao.execute(status -> repository.findById(original.getId()).orElseThrow());
		Noticia segundaLeitura = transacao.execute(status -> repository.findById(original.getId()).orElseThrow());

		transacao.executeWithoutResult(status -> {
			primeiraLeitura.atualizar("lock-primeiro", "tag", "Título primeiro", "Resumo primeiro",
					"Conteúdo primeiro", null, null, null, null, EstadoEditorial.RASCUNHO, 0, autorId, AGORA);
			repository.saveAndFlush(primeiraLeitura);
		});

		Throwable falha = catchThrowable(() -> transacao.executeWithoutResult(status -> {
			segundaLeitura.atualizar("lock-segundo", "tag", "Título segundo", "Resumo segundo",
					"Conteúdo segundo", null, null, null, null, EstadoEditorial.RASCUNHO, 0, autorId, AGORA);
			repository.saveAndFlush(segundaLeitura);
		}));
		assertThat(possuiFalhaOtimista(falha)).isTrue();

		Noticia persistida = repository.findById(original.getId()).orElseThrow();
		assertThat(persistida.getSlug()).isEqualTo("lock-primeiro");
		assertThat(persistida.getVersao()).isEqualTo(1L);
	}

	@Test
	void devePersistirAuditoriaComCamposMasNuncaComValoresEditorais() throws Exception {
		Long autorId = criarUsuario();
		UUID correlationId = UUID.randomUUID();
		AtomicReference<Noticia> criada = new AtomicReference<>();
		MockHttpServletRequest request = new MockHttpServletRequest();
		request.addHeader(CorrelationIdFilter.HEADER_NAME, correlationId.toString());
		MockHttpServletResponse response = new MockHttpServletResponse();
		FilterChain chain = (servletRequest, servletResponse) -> criada.set(service.criar(
				"auditoria-sem-valores", "tecnologia", "Título confidencial de fixture",
				"Resumo confidencial de fixture", "Conteúdo confidencial de fixture", null, null,
				null, "/noticias/auditoria-sem-valores", 0, EstadoEditorial.RASCUNHO, autorId));

		correlationIdFilter.doFilter(request, response, chain);

		String campos = jdbcTemplate.queryForObject(
				"select ds_campos_alterados from tb_auditorias where ds_recurso = 'noticia' and id_recurso = ? order by id_auditoria desc limit 1",
				String.class, criada.get().getId());
		assertThat(campos).contains("slug", "titulo", "resumo", "conteudo")
				.doesNotContain("Título confidencial de fixture", "Resumo confidencial de fixture",
						"Conteúdo confidencial de fixture");
	}

	private Noticia persistir(String slug, EstadoEditorial estado, Instant publicacao, Long autorId) {
		Noticia noticia = Noticia.criar(UUID.randomUUID(), slug, "tecnologia", "Título " + slug,
				"Resumo " + slug, "Conteúdo " + slug, publicacao, null, null, null, estado, 0, autorId);
		return repository.saveAndFlush(noticia);
	}

	private Long criarUsuario() {
		Usuario usuario = Usuario.criar("noticia-it-" + UUID.randomUUID() + "@example.com", "hash-fixture");
		return usuarioRepository.saveAndFlush(usuario).getId();
	}

	private static boolean possuiFalhaOtimista(Throwable falha) {
		for (Throwable atual = falha; atual != null; atual = atual.getCause()) {
			if (atual instanceof OptimisticLockingFailureException || atual instanceof OptimisticLockException) {
				return true;
			}
		}
		return false;
	}
}
