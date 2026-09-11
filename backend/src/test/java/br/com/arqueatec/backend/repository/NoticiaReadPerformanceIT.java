package br.com.arqueatec.backend.repository;

import br.com.arqueatec.backend.config.PostgresIntegrationTest;
import br.com.arqueatec.backend.domain.noticia.EstadoEditorial;
import br.com.arqueatec.backend.domain.noticia.Noticia;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.Timeout;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Mede a leitura pública com 500 registros no mesmo ambiente PostgreSQL usado nos ITs.
 *
 * <p>Metodologia: 5 consultas de aquecimento, seguidas de 20 amostras para a lista
 * (20 itens) e 20 para o detalhe por slug. O p95 é o elemento de índice
 * {@code ceil(0,95 * n) - 1} da série ordenada, sem incluir a carga dos fixtures.
 * O teste exige PostgreSQL real via {@link PostgresIntegrationTest}; sem Docker ele é
 * automaticamente desabilitado pelo guard comum do projeto.</p>
 */
@SpringBootTest
@ActiveProfiles("test")
class NoticiaReadPerformanceIT extends PostgresIntegrationTest {

	private static final Instant AGORA = Instant.parse("2026-09-08T15:00:00Z");
	private static final int QUANTIDADE_FIXTURE = 500;
	private static final int TAMANHO_PAGINA = 20;
	private static final int AQUECIMENTOS = 5;
	private static final int AMOSTRAS = 20;

	@Autowired
	private NoticiaRepository repository;

	@Autowired
	private JdbcTemplate jdbcTemplate;

	@PersistenceContext
	private EntityManager entityManager;

	@BeforeEach
	void limparDadosDoCenario() {
		jdbcTemplate.update("delete from tb_auditorias where ds_recurso = 'noticia'");
		jdbcTemplate.update("delete from tb_noticias");
	}

	@Test
	@Timeout(30)
	void deveManterP95DaListaEAberturaDoDetalheDentroDasMetas() {
		inserirFixturesDePerformance();
		PageRequest pagina = PageRequest.of(0, TAMANHO_PAGINA,
				Sort.by(Sort.Direction.DESC, "publicacao"));
		String slugDetalhe = "performance-noticia-250";

		for (int i = 0; i < AQUECIMENTOS; i++) {
			assertThat(repository.buscarPublicas(AGORA, null, null, pagina).getNumberOfElements())
					.isEqualTo(TAMANHO_PAGINA);
			assertThat(repository.buscarPublicaPorSlug(slugDetalhe, AGORA)).isPresent();
		}
		entityManager.clear();

		List<Long> amostrasLista = medir(AMOSTRAS, () -> {
			Page<Noticia> resultado = repository.buscarPublicas(AGORA, null, null, pagina);
			assertThat(resultado.getNumberOfElements()).isEqualTo(TAMANHO_PAGINA);
		});
		List<Long> amostrasDetalhe = medir(AMOSTRAS, () ->
				assertThat(repository.buscarPublicaPorSlug(slugDetalhe, AGORA)).isPresent());

		long p95Lista = percentil95(amostrasLista);
		long p95Detalhe = percentil95(amostrasDetalhe);
		assertThat(p95Lista)
				.as("p95 da lista em nanos: %s", p95Lista)
				.isLessThan(Duration.ofMillis(300).toNanos());
		assertThat(p95Detalhe)
				.as("p95 do detalhe em nanos: %s", p95Detalhe)
				.isLessThan(Duration.ofMillis(200).toNanos());
	}

	private void inserirFixturesDePerformance() {
		List<Noticia> noticias = new ArrayList<>(QUANTIDADE_FIXTURE);
		for (int indice = 0; indice < QUANTIDADE_FIXTURE; indice++) {
			String sufixo = String.format(java.util.Locale.ROOT, "%03d", indice);
			noticias.add(Noticia.criar(UUID.randomUUID(), "performance-noticia-" + sufixo,
					"performance", "Título de performance " + sufixo,
					"Resumo de performance " + sufixo, "Conteúdo de performance " + sufixo,
					AGORA.minusSeconds(QUANTIDADE_FIXTURE - indice), null, null, null,
					EstadoEditorial.PUBLICADO, indice, null));
		}
		repository.saveAllAndFlush(noticias);
		entityManager.clear();
	}

	private static List<Long> medir(int quantidade, Runnable consulta) {
		List<Long> duracoes = new ArrayList<>(quantidade);
		for (int indice = 0; indice < quantidade; indice++) {
			long inicio = System.nanoTime();
			consulta.run();
			duracoes.add(System.nanoTime() - inicio);
		}
		return duracoes;
	}

	private static long percentil95(List<Long> duracoes) {
		long[] ordenadas = duracoes.stream().mapToLong(Long::longValue).sorted().toArray();
		int indice = (int) Math.ceil(ordenadas.length * 0.95) - 1;
		return ordenadas[Math.max(0, indice)];
	}
}
