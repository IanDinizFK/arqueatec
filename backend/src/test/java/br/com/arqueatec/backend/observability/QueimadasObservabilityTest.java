package br.com.arqueatec.backend.observability;

import br.com.arqueatec.backend.domain.queimadas.EstadoRetratoQueimada;
import br.com.arqueatec.backend.domain.queimadas.FonteQueimada;
import br.com.arqueatec.backend.domain.queimadas.LoteQueimada;
import br.com.arqueatec.backend.domain.queimadas.RetratoQueimada;
import br.com.arqueatec.backend.domain.queimadas.StatusLoteQueimada;
import br.com.arqueatec.backend.repository.queimadas.RetratoQueimadaRepository;
import io.micrometer.core.instrument.MeterRegistry;
import io.micrometer.core.instrument.simple.SimpleMeterRegistry;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.boot.health.contributor.Health;
import org.springframework.boot.health.contributor.Status;

import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class QueimadasObservabilityTest {

	private RetratoQueimadaRepository retratoRepository;
	private MeterRegistry meterRegistry;
	private QueimadasMetrics metrics;
	private QueimadasHealthIndicator healthIndicator;

	@BeforeEach
	void setUp() {
		retratoRepository = mock(RetratoQueimadaRepository.class);
		meterRegistry = new SimpleMeterRegistry();
		metrics = new QueimadasMetrics(meterRegistry, retratoRepository);
		healthIndicator = new QueimadasHealthIndicator(retratoRepository);
	}

	@Test
	void deveRegistrarEMensurarMetricasComTagsFechadas() {
		metrics.registrarColeta("INPE", "sucesso", "none");
		metrics.registrarFocosIngeridos(1500);
		metrics.registrarBloqueioRateLimit();
		metrics.registrarPayloadExcedido("mvt");

		assertThat(meterRegistry.get("arqueatec.queimadas.coletas")
				.tag("fonte", "INPE")
				.tag("resultado", "sucesso")
				.tag("motivo", "none")
				.counter().count()).isEqualTo(1.0);

		assertThat(meterRegistry.get("arqueatec.queimadas.focos_ingeridos")
				.tag("fonte", "INPE")
				.counter().count()).isEqualTo(1500.0);

		assertThat(meterRegistry.get("arqueatec.queimadas.rate_limit_bloqueios")
				.counter().count()).isEqualTo(1.0);

		assertThat(meterRegistry.get("arqueatec.queimadas.payload_excedido")
				.tag("recurso", "mvt")
				.counter().count()).isEqualTo(1.0);
	}

	@Test
	void deveCalcularIdadeDoRetratoCorretamente() {
		LocalDate competencia = LocalDate.now().minusDays(2);
		RetratoQueimada retrato = criarRetratoValido(competencia, Instant.now().minus(2, ChronoUnit.DAYS));
		when(retratoRepository.buscarPorFonteCodigoComLote("INPE")).thenReturn(Optional.of(retrato));

		double idadeHoras = metrics.calcularIdadeRetratoHoras();
		assertThat(idadeHoras).isGreaterThanOrEqualTo(48.0);
	}

	@Test
	void deveRetornarMenosUmQuandoNaoHaRetratoValido() {
		when(retratoRepository.buscarPorFonteCodigoComLote("INPE")).thenReturn(Optional.empty());

		double idadeHoras = metrics.calcularIdadeRetratoHoras();
		assertThat(idadeHoras).isEqualTo(-1.0);
	}

	@Test
	void deveRetornarSemDadosQuandoNaoExisteLoteValido() {
		when(retratoRepository.buscarPorFonteCodigoComLote("INPE")).thenReturn(Optional.empty());

		Health health = healthIndicator.health();
		assertThat(health.getStatus()).isEqualTo(QueimadasHealthIndicator.SEM_DADOS);
		assertThat(health.getDetails().get("motivo")).isEqualTo("Nenhum lote válido publicado no sistema");
	}

	@Test
	void deveRetornarUpQuandoExisteLoteValidoRecente() {
		RetratoQueimada retrato = criarRetratoValido(LocalDate.now().minusDays(1), Instant.now().minus(2, ChronoUnit.HOURS));
		when(retratoRepository.buscarPorFonteCodigoComLote("INPE")).thenReturn(Optional.of(retrato));

		Health health = healthIndicator.health();
		assertThat(health.getStatus()).isEqualTo(Status.UP);
		assertThat(health.getDetails().get("desatualizado")).isEqualTo(false);
		assertThat(health.getDetails().get("competencia")).isEqualTo(String.valueOf(LocalDate.now().minusDays(1)));
	}

	@Test
	void deveSinalizarDesatualizadoQuandoPublicacaoTemMaisDe36Horas() {
		RetratoQueimada retrato = criarRetratoValido(LocalDate.now().minusDays(3), Instant.now().minus(40, ChronoUnit.HOURS));
		when(retratoRepository.buscarPorFonteCodigoComLote("INPE")).thenReturn(Optional.of(retrato));

		Health health = healthIndicator.health();
		assertThat(health.getStatus()).isEqualTo(Status.UP);
		assertThat(health.getDetails().get("desatualizado")).isEqualTo(true);
	}

	private RetratoQueimada criarRetratoValido(LocalDate competencia, Instant ultimaPublicacao) {
		FonteQueimada fonte = FonteQueimada.criar("INPE", "Programa Queimadas", "https://dataserver-coids.inpe.br", "Public", "v1");
		LoteQueimada lote = LoteQueimada.iniciar(fonte, competencia, competencia, "v1", Instant.now());
		lote.publicar(Instant.now());

		RetratoQueimada retrato = RetratoQueimada.criar(fonte, Instant.now());
		retrato.publicar(lote, competencia, ultimaPublicacao);
		return retrato;
	}
}
