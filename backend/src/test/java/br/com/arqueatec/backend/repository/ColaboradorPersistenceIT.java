package br.com.arqueatec.backend.repository;

import br.com.arqueatec.backend.config.PostgresIntegrationTest;
import br.com.arqueatec.backend.domain.auth.Usuario;
import br.com.arqueatec.backend.domain.colaborador.Colaborador;
import br.com.arqueatec.backend.domain.imagem.Imagem;
import br.com.arqueatec.backend.domain.noticia.EstadoEditorial;
import br.com.arqueatec.backend.exception.ResourceNotFoundException;
import br.com.arqueatec.backend.observability.CorrelationIdFilter;
import br.com.arqueatec.backend.service.ColaboradorService;
import jakarta.persistence.OptimisticLockException;
import jakarta.servlet.FilterChain;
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

import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicReference;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.api.Assertions.catchThrowable;

/** Evidências PostgreSQL de constraints, filtros, lock otimista, soft delete e auditoria. */
@SpringBootTest
@ActiveProfiles("test")
class ColaboradorPersistenceIT extends PostgresIntegrationTest {
	private static final String SHA256 = "a".repeat(64);

	@Autowired
	private ColaboradorRepository repository;

	@Autowired
	private ColaboradorService service;

	@Autowired
	private ImagemRepository imagemRepository;

	@Autowired
	private UsuarioRepository usuarioRepository;

	@Autowired
	private JdbcTemplate jdbcTemplate;

	@Autowired
	private PlatformTransactionManager transactionManager;

	@Autowired
	private CorrelationIdFilter correlationIdFilter;

	@BeforeEach
	void limparColaboradoresEAuditorias() {
		jdbcTemplate.update("delete from tb_auditorias where ds_recurso = 'colaborador'");
		jdbcTemplate.update("delete from tb_colaboradores");
	}

	@Test
	void deveReforcarConstraintsDePublicacaoEForeignKeyDaImagem() {
		String slugPublicacao = "constraint-publicacao-" + UUID.randomUUID();
		assertThatThrownBy(() -> jdbcTemplate.update("""
				insert into tb_colaboradores
					(ek_slug, ds_nome, ds_funcao, fl_publicacao_autorizada,
					 ds_estado_editorial, nu_ordem, nu_versao)
				values (?, 'Perfil de fixture', 'Funcao de fixture', false, 'PUBLICADO', 0, 0)
				""", slugPublicacao))
				.isInstanceOf(DataIntegrityViolationException.class);

		String slugImagem = "constraint-imagem-" + UUID.randomUUID();
		assertThatThrownBy(() -> jdbcTemplate.update("""
				insert into tb_colaboradores
					(ek_slug, ds_nome, ds_funcao, fk_imagem_id, ds_imagem_alt,
					 fl_publicacao_autorizada, ds_estado_editorial, nu_ordem, nu_versao)
				values (?, 'Perfil de fixture', 'Funcao de fixture', ?, 'Imagem de fixture',
					 false, 'RASCUNHO', 0, 0)
				""", slugImagem, Long.MAX_VALUE))
				.isInstanceOf(DataIntegrityViolationException.class);
	}

	@Test
	void deveAplicarIndiceParcialDeSlugApenasParaColaboradoresAtivos() {
		String indexDefinition = jdbcTemplate.queryForObject(
				"select indexdef from pg_indexes where tablename = 'tb_colaboradores' "
						+ "and indexname = 'uq_colaborador_slug_ativo'", String.class);
		assertThat(indexDefinition).isNotNull().containsIgnoringCase("where").containsIgnoringCase("deleted_at");

		Colaborador ativa = persistirRascunho("slug-reutilizavel");
		Colaborador duplicada = Colaborador.criar(UUID.randomUUID(), "slug-reutilizavel",
				"Perfil duplicado", "Funcao de fixture", null, null, null, null, null, null,
				false, EstadoEditorial.RASCUNHO, 0, null);
		assertThatThrownBy(() -> repository.saveAndFlush(duplicada))
				.isInstanceOf(DataIntegrityViolationException.class);

		jdbcTemplate.update("update tb_colaboradores set deleted_at = current_timestamp where id_colaborador = ?",
				ativa.getId());
		assertThat(repository.saveAndFlush(duplicada).getSlug()).isEqualTo("slug-reutilizavel");
	}

	@Test
	void deveFiltrarPublicasEAdministrativasPorEstadoBuscaEExclusaoLogica() {
		Imagem imagem = persistirImagem();
		Colaborador publicada = persistir("publicado-fixture", EstadoEditorial.PUBLICADO, true, imagem, 1);
		Colaborador rascunho = persistir("rascunho-fixture", EstadoEditorial.RASCUNHO, false, null, 2);
		Colaborador arquivada = persistir("arquivado-fixture", EstadoEditorial.ARQUIVADO, false, null, 3);
		Colaborador excluida = persistir("excluido-fixture", EstadoEditorial.PUBLICADO, true, imagem, 4);
		jdbcTemplate.update("update tb_colaboradores set deleted_at = current_timestamp where id_colaborador = ?",
				excluida.getId());

		PageRequest pagina = PageRequest.of(0, 20, Sort.by(Sort.Direction.ASC, "ordem"));
		Page<Colaborador> publicas = service.listarPublicas(" publicado ", pagina);
		assertThat(publicas.getContent()).extracting(Colaborador::getSlug)
				.containsExactly(publicada.getSlug())
				.doesNotContain(rascunho.getSlug(), arquivada.getSlug(), excluida.getSlug());
		assertThat(service.buscarPublica(publicada.getSlug())).isNotNull();
		assertThatThrownBy(() -> service.buscarPublica(rascunho.getSlug()))
				.isInstanceOf(ResourceNotFoundException.class);

		Page<Colaborador> administrativas = service.listarAdministrativas(null, null, pagina);
		assertThat(administrativas.getContent()).extracting(Colaborador::getSlug)
				.containsExactly(publicada.getSlug(), rascunho.getSlug(), arquivada.getSlug());

		Page<Colaborador> filtradas = service.listarAdministrativas(EstadoEditorial.RASCUNHO,
				" rascunho ", pagina);
		assertThat(filtradas.getContent()).extracting(Colaborador::getSlug)
				.containsExactly(rascunho.getSlug());
	}

	@Test
	void deveRejeitarAtualizacaoConcorrenteSemSobrescreverVersaoRecente() {
		Long autorId = criarUsuario();
		Colaborador original = persistir("lock-otimista", EstadoEditorial.RASCUNHO, false, null, 0, autorId);
		TransactionTemplate transacao = new TransactionTemplate(transactionManager);
		Colaborador primeiraLeitura = transacao.execute(status ->
				repository.findById(original.getId()).orElseThrow());
		Colaborador segundaLeitura = transacao.execute(status ->
				repository.findById(original.getId()).orElseThrow());

		transacao.executeWithoutResult(status -> {
			primeiraLeitura.atualizar("lock-primeiro", "Perfil primeiro", "Funcao de fixture",
					null, null, null, null, null, null, false, EstadoEditorial.RASCUNHO, 0, autorId);
			repository.saveAndFlush(primeiraLeitura);
		});

		Throwable falha = catchThrowable(() -> transacao.executeWithoutResult(status -> {
			segundaLeitura.atualizar("lock-segundo", "Perfil segundo", "Funcao de fixture",
					null, null, null, null, null, null, false, EstadoEditorial.RASCUNHO, 0, autorId);
			repository.saveAndFlush(segundaLeitura);
		}));
		assertThat(possuiFalhaOtimista(falha)).isTrue();

		Colaborador persistida = repository.findById(original.getId()).orElseThrow();
		assertThat(persistida.getSlug()).isEqualTo("lock-primeiro");
		assertThat(persistida.getVersao()).isEqualTo(1L);
	}

	@Test
	void devePersistirSoftDeleteEAuditoriaSemCamposOuValoresPessoais() throws Exception {
		Long autorId = criarUsuario();
		String nomeFixture = "Perfil tecnico fixture 001";
		String biografiaFixture = "Biografia sintetica de teste";
		String urlFixture = "https://social.test/fixture-001";
		AtomicReference<Colaborador> criada = new AtomicReference<>();
		MockHttpServletRequest request = new MockHttpServletRequest();
		request.addHeader(CorrelationIdFilter.HEADER_NAME, UUID.randomUUID().toString());
		MockHttpServletResponse response = new MockHttpServletResponse();
		FilterChain chain = (servletRequest, servletResponse) -> {
			criada.set(service.criar("auditoria-fixture", nomeFixture, "Funcao de fixture", "Credencial fixture",
					biografiaFixture, null, null, null, urlFixture, false, 0,
					EstadoEditorial.RASCUNHO, autorId));
			service.remover(criada.get().getPublicId(), 0L, autorId);
		};

		correlationIdFilter.doFilter(request, response, chain);

		Map<String, Object> colaborador = jdbcTemplate.queryForMap(
				"select deleted_at, deleted_by from tb_colaboradores where id_colaborador = ?",
				criada.get().getId());
		assertThat(colaborador.get("deleted_at")).isNotNull();
		assertThat(colaborador.get("deleted_by")).isEqualTo(autorId);

		List<Map<String, Object>> auditorias = jdbcTemplate.queryForList(
				"select ds_acao, ds_campos_alterados from tb_auditorias "
						+ "where ds_recurso = 'colaborador' and id_recurso = ? order by id_auditoria",
				criada.get().getId());
		assertThat(auditorias).hasSize(2);
		assertThat(auditorias).extracting(registro -> registro.get("ds_acao"))
				.containsExactly("CRIAR", "REMOVER");
		String campos = auditorias.stream()
				.map(registro -> String.valueOf(registro.get("ds_campos_alterados")))
				.reduce("", (acumulado, atual) -> acumulado + "," + atual);
		assertThat(campos).contains("deleted_at", "deleted_by")
				.doesNotContain("nome", "biografia", "credenciais", "url_social")
				.doesNotContain(nomeFixture, biografiaFixture, urlFixture);
		assertThat(repository.buscarPublicaPorSlug("auditoria-fixture")).isEmpty();
	}

	private Colaborador persistirRascunho(String slug) {
		return persistir(slug, EstadoEditorial.RASCUNHO, false, null, 0);
	}

	private Colaborador persistir(String slug, EstadoEditorial estado, boolean autorizada,
			Imagem imagem, int ordem) {
		return persistir(slug, estado, autorizada, imagem, ordem, null);
	}

	private Colaborador persistir(String slug, EstadoEditorial estado, boolean autorizada,
			Imagem imagem, int ordem, Long autorId) {
		String alt = imagem == null ? null : "Imagem de fixture";
		Colaborador colaborador = Colaborador.criar(UUID.randomUUID(), slug,
				"Perfil " + slug, "Funcao de fixture", null, null, imagem, alt, null, null,
				autorizada, estado, ordem, autorId);
		return repository.saveAndFlush(colaborador);
	}

	private Imagem persistirImagem() {
		UUID publicId = UUID.randomUUID();
		return imagemRepository.saveAndFlush(Imagem.criar(publicId, publicId + ".png", "image/png",
				3, 1, 1, SHA256, null));
	}

	private Long criarUsuario() {
		Usuario usuario = Usuario.criar("colaborador-it-" + UUID.randomUUID() + "@example.com", "hash-fixture");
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
