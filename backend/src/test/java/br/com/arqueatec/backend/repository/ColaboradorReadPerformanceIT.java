package br.com.arqueatec.backend.repository;

import br.com.arqueatec.backend.config.PostgresIntegrationTest;
import br.com.arqueatec.backend.domain.colaborador.Colaborador;
import br.com.arqueatec.backend.domain.imagem.Imagem;
import br.com.arqueatec.backend.domain.noticia.EstadoEditorial;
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
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.test.context.ActiveProfiles;

import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

/** Mede a leitura pública de colaboradores com PostgreSQL real e 100 fixtures. */
@SpringBootTest
@ActiveProfiles("test")
class ColaboradorReadPerformanceIT extends PostgresIntegrationTest {
	private static final Logger LOG = LoggerFactory.getLogger(ColaboradorReadPerformanceIT.class);
	private static final int QUANTIDADE_FIXTURE = 100;
	private static final int TAMANHO_PAGINA = 20;
	private static final int AQUECIMENTOS = 5;
	private static final int AMOSTRAS = 20;
	private static final String SHA256 = "a".repeat(64);

	@Autowired
	private ColaboradorRepository repository;

	@Autowired
	private ImagemRepository imagemRepository;

	@Autowired
	private JdbcTemplate jdbcTemplate;

	@PersistenceContext
	private EntityManager entityManager;

	@BeforeEach
	void limparCenario() {
		jdbcTemplate.update("delete from tb_auditorias where ds_recurso = 'colaborador'");
		jdbcTemplate.update("delete from tb_colaboradores");
	}

	@Test
	@Timeout(30)
	void deveManterP95DaListaPublicaComCemColaboradoresAbaixoDeTrezentosMilissegundos() {
		inserirFixtures();
		PageRequest pagina = PageRequest.of(0, TAMANHO_PAGINA,
				Sort.by(Sort.Direction.ASC, "ordem"));

		for (int indice = 0; indice < AQUECIMENTOS; indice++) {
			assertThat(repository.buscarPublicas(null, pagina).getNumberOfElements())
					.isEqualTo(TAMANHO_PAGINA);
		}
		entityManager.clear();

		List<Long> amostras = medir(AMOSTRAS, () -> {
			Page<Colaborador> resultado = repository.buscarPublicas(null, pagina);
			assertThat(resultado.getNumberOfElements()).isEqualTo(TAMANHO_PAGINA);
			entityManager.clear();
		});

		long p95 = percentil95(amostras);
		LOG.info("Métrica T-021: lista pública de {} colaboradores, p95={} ns ({} ms)",
				QUANTIDADE_FIXTURE, p95, Duration.ofNanos(p95).toMillis());
		assertThat(p95)
				.as("p95 da lista pública em nanos: %s (%s ms)", p95,
						Duration.ofNanos(p95).toMillis())
				.isLessThan(Duration.ofMillis(300).toNanos());
	}

	private void inserirFixtures() {
		UUID imagemPublicId = UUID.randomUUID();
		Imagem imagem = imagemRepository.saveAndFlush(Imagem.criar(imagemPublicId,
				imagemPublicId + ".png", "image/png", 3, 1, 1, SHA256, null));
		List<Colaborador> colaboradores = new ArrayList<>(QUANTIDADE_FIXTURE);
		for (int indice = 0; indice < QUANTIDADE_FIXTURE; indice++) {
			String sufixo = String.format(java.util.Locale.ROOT, "%03d", indice);
			colaboradores.add(Colaborador.criar(UUID.randomUUID(), "performance-colaborador-" + sufixo,
					"Perfil de fixture " + sufixo, "Funcao de fixture", null, null, imagem,
					"Imagem de fixture", null, null, true, EstadoEditorial.PUBLICADO, indice, null));
		}
		repository.saveAllAndFlush(colaboradores);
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
