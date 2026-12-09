package br.com.arqueatec.backend.service;

import br.com.arqueatec.backend.config.PostgresIntegrationTest;
import br.com.arqueatec.backend.domain.contato.MotivoContato;
import br.com.arqueatec.backend.domain.contato.PerfilContato;
import br.com.arqueatec.backend.domain.contato.SolicitacaoContato;
import br.com.arqueatec.backend.domain.contato.StatusAtendimento;
import br.com.arqueatec.backend.repository.SolicitacaoContatoRepository;
import br.com.arqueatec.backend.web.dto.contato.ContatoMapper;
import jakarta.persistence.EntityManager;
import jakarta.persistence.EntityManagerFactory;
import jakarta.persistence.PersistenceContext;
import org.hibernate.SessionFactory;
import org.hibernate.stat.Statistics;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** Filtros combinados da listagem administrativa e ausência de N+1, contra PostgreSQL real. */
@SpringBootTest(properties = "spring.jpa.properties.hibernate.generate_statistics=true")
@ActiveProfiles("test")
class AdminContatoListagemIT extends PostgresIntegrationTest {
	private static final Instant BASE = Instant.parse("2026-11-01T12:00:00Z");

	@Autowired
	private AdminContatoService service;
	@Autowired
	private SolicitacaoContatoRepository repository;
	@Autowired
	private ContatoMapper mapper;
	@Autowired
	private JdbcTemplate jdbcTemplate;
	@Autowired
	private EntityManagerFactory entityManagerFactory;
	@PersistenceContext
	private EntityManager entityManager;

	@BeforeEach
	void limpar() {
		jdbcTemplate.update("delete from tb_solicitacoes_contato");
	}

	@Test
	void deveAplicarMotivoPerfilEPeriodoCombinados() {
		salvar("a", PerfilContato.PRODUTOR, MotivoContato.COMPRA, BASE);
		salvar("b", PerfilContato.PRODUTOR, MotivoContato.REVENDA, BASE.plusSeconds(60));
		salvar("c", PerfilContato.OUTRO, MotivoContato.COMPRA, BASE.plusSeconds(120));
		salvar("d", PerfilContato.PRODUTOR, MotivoContato.COMPRA, BASE.plusSeconds(86_400 * 5L));
		SolicitacaoContato anonimizado = SolicitacaoContato.criar(hash(), hash(), "x", "y", null, "x@example.com", "8399",
				PerfilContato.PRODUTOR, MotivoContato.COMPRA, null, List.of("Mel"), "v1", "atendimento", BASE,
				BASE.plusSeconds(3600), BASE.plusSeconds(3600));
		anonimizado.anonimizar(BASE.plusSeconds(10));
		repository.saveAndFlush(anonimizado);
		PageRequest pagina = PageRequest.of(0, 20, Sort.by(Sort.Direction.DESC, "criadoEm"));

		assertThat(service.listar(null, null, null, null, null, null, pagina).getTotalElements()).isEqualTo(4);
		assertThat(service.listar(null, null, MotivoContato.COMPRA, null, null, null, pagina).getTotalElements()).isEqualTo(3);
		assertThat(service.listar(null, null, null, PerfilContato.PRODUTOR, null, null, pagina).getTotalElements()).isEqualTo(3);
		assertThat(service.listar(null, null, MotivoContato.COMPRA, PerfilContato.PRODUTOR, null, null, pagina)
				.getTotalElements()).isEqualTo(2);
		assertThat(service.listar(StatusAtendimento.RECEBIDA, null, MotivoContato.COMPRA, PerfilContato.PRODUTOR, BASE,
				BASE.plusSeconds(86_400), pagina).getTotalElements()).isEqualTo(1);
		assertThat(service.listar(StatusAtendimento.CONCLUIDA, null, null, null, null, null, pagina).getTotalElements())
				.isZero();
	}

	@Test
	void deveRejeitarPeriodoInvertido() {
		assertThatThrownBy(() -> service.listar(null, null, null, null, BASE.plusSeconds(1), BASE, PageRequest.of(0, 20)))
				.isInstanceOf(br.com.arqueatec.backend.exception.ContatoRejeitadoException.class);
	}

	@Test
	void deveListarPaginaComNoMaximoTresConsultasSemNMaisUm() {
		for (int i = 0; i < 30; i++) {
			salvar("n" + i, PerfilContato.PRODUTOR, MotivoContato.COMPRA, BASE.plusSeconds(i));
		}
		entityManager.clear();
		Statistics estatisticas = entityManagerFactory.unwrap(SessionFactory.class).getStatistics();
		estatisticas.clear();

		Page<SolicitacaoContato> pagina = service.listar(null, null, null, null, null, null,
				PageRequest.of(0, 20, Sort.by(Sort.Direction.DESC, "criadoEm")));
		var resposta = mapper.toPage(pagina);

		assertThat(resposta.content()).hasSize(20);
		assertThat(resposta.content()).allSatisfy(item -> assertThat(item.produtos()).containsExactly("Mel", "Própolis"));
		assertThat(estatisticas.getPrepareStatementCount())
				.as("consultas preparadas para uma página de 20 contatos")
				.isLessThanOrEqualTo(3);
	}

	private void salvar(String nome, PerfilContato perfil, MotivoContato motivo, Instant criadoEm) {
		repository.saveAndFlush(SolicitacaoContato.criar(hash(), hash(), nome, "Sobrenome", null, nome + "@example.com",
				"83999990000", perfil, motivo, "mensagem", List.of("Mel", "Própolis"), "v1", "atendimento", criadoEm,
				criadoEm.plusSeconds(86_400), criadoEm.plusSeconds(86_400)));
	}

	private static String hash() {
		return (UUID.randomUUID().toString() + UUID.randomUUID()).replace("-", "").substring(0, 64);
	}
}
