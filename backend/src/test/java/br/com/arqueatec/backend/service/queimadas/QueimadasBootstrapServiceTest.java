package br.com.arqueatec.backend.service.queimadas;

import br.com.arqueatec.backend.config.QueimadasProperties;
import br.com.arqueatec.backend.domain.queimadas.StatusLoteQueimada;
import br.com.arqueatec.backend.repository.queimadas.LoteQueimadaRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.util.unit.DataSize;

import java.time.Duration;
import java.time.LocalDate;
import java.time.Period;
import java.time.YearMonth;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class QueimadasBootstrapServiceTest {

	@Mock
	private ColetaInpeService coletaInpeService;

	@Mock
	private LoteQueimadaRepository loteRepository;

	private QueimadasProperties properties;

	@BeforeEach
	void setUp() {
		properties = new QueimadasProperties(
				new QueimadasProperties.FonteProperties("https://dataserver-coids.inpe.br", List.of("dataserver-coids.inpe.br")),
				new QueimadasProperties.FonteProperties("https://api.mapbiomas.org", List.of("api.mapbiomas.org")),
				new QueimadasProperties.SchedulerProperties("0 30 10 * * *", "America/Sao_Paulo"),
				new QueimadasProperties.HttpProperties(Duration.ofSeconds(10), Duration.ofSeconds(60), 3, Duration.ofMillis(10)),
				new QueimadasProperties.RetentionProperties(Period.ofMonths(24), 500),
				new QueimadasProperties.CacheProperties(Duration.ofHours(24), 10_000_000L),
				new QueimadasProperties.LimitsProperties(2000, DataSize.ofMegabytes(1), DataSize.ofKilobytes(256), 14),
				new QueimadasProperties.RateLimitProperties(120, Duration.ofMinutes(1), false)
		);
	}

	@Test
	void naoDeveFazerNadaQuandoDesabilitado() {
		QueimadasBootstrapService service = new QueimadasBootstrapService(coletaInpeService, loteRepository, properties, false, 365);
		service.aoAplicacaoPronta();

		verify(loteRepository, never()).buscarCompetenciasPublicadas(any(), any(), any(), any());
		verify(coletaInpeService, never()).executarColeta(any());
	}

	@Test
	void naoDeveDispararColetaQuandoHistoricoJaEstaCompleto() {
		LocalDate fim = LocalDate.now(properties.scheduler().zoneId()).minusDays(1);
		List<LocalDate> competencias = java.util.stream.LongStream.range(0, 365)
				.mapToObj(fim::minusDays)
				.toList();
		when(loteRepository.buscarCompetenciasPublicadas("INPE", StatusLoteQueimada.PUBLICADO,
				fim.minusDays(364), fim)).thenReturn(competencias);

		QueimadasBootstrapService service = new QueimadasBootstrapService(coletaInpeService, loteRepository, properties, true, 365);
		service.aoAplicacaoPronta();

		verify(coletaInpeService, never()).executarColeta(any());
	}

	@Test
	void deveTentarOntemEDepoisAnteontemSeOntemNaoPublicar() {
		when(loteRepository.buscarCompetenciasPublicadas(any(), any(), any(), any())).thenReturn(List.of());
		when(coletaInpeService.executarColeta(any()))
				.thenReturn(ResultadoColetaQueimada.rejeitado(1L, "INPE", LocalDate.now().minusDays(1), 0, 0, "404", "Not found"))
				.thenReturn(ResultadoColetaQueimada.sucesso(2L, "INPE", LocalDate.now().minusDays(2), 100, 100, 0));

		QueimadasBootstrapService service = new QueimadasBootstrapService(coletaInpeService, loteRepository, properties, true, 2);
		ResultadoColetaQueimada resultado = service.executarBootstrap();

		assertThat(resultado).isNotNull();
		assertThat(resultado.publicado()).isTrue();
		assertThat(resultado.aceitos()).isEqualTo(100);
	}

	@Test
	void deveRejeitarCoberturaMaiorQueAJanelaMaxima() {
		org.assertj.core.api.Assertions.assertThatThrownBy(() ->
				new QueimadasBootstrapService(coletaInpeService, loteRepository, properties, true, 366))
				.isInstanceOf(IllegalArgumentException.class);
	}

	@Test
	void deveColetarSomenteCompetenciasAusentes() {
		LocalDate ontem = LocalDate.now(properties.scheduler().zoneId()).minusDays(1);
		LocalDate ausente = ontem.minusDays(1);
		when(loteRepository.buscarCompetenciasPublicadas("INPE", StatusLoteQueimada.PUBLICADO,
				ontem.minusDays(2), ontem)).thenReturn(List.of(ontem, ontem.minusDays(2)));
		when(coletaInpeService.executarColeta(ausente))
				.thenReturn(ResultadoColetaQueimada.sucesso(3L, "INPE", ausente, 25, 25, 0));

		QueimadasBootstrapService service = new QueimadasBootstrapService(
				coletaInpeService, loteRepository, properties, true, 3);
		service.executarBootstrap();

		verify(coletaInpeService, times(1)).executarColeta(ausente);
	}

	@Test
	void deveExecutarColetaMensalParaMesesAnterioresAusentes() {
		LocalDate ontem = LocalDate.now(properties.scheduler().zoneId()).minusDays(1);
		YearMonth mesPassado = YearMonth.from(ontem).minusMonths(1);

		when(loteRepository.buscarCompetenciasPublicadas(any(), any(), any(), any())).thenReturn(List.of(ontem));
		when(loteRepository.buscarLotesPublicadosNoIntervalo(any(), any(), any(), any())).thenReturn(List.of());
		when(coletaInpeService.executarColetaMensal(eq(mesPassado), any()))
				.thenAnswer(invocation -> {
					@SuppressWarnings("unchecked")
					java.util.Set<LocalDate> pendentes = invocation.getArgument(1);
					return new ColetaInpeService.ResultadoColetaMensal(
							mesPassado, pendentes, java.util.Set.of(), 500, 500);
				});

		QueimadasBootstrapService service = new QueimadasBootstrapService(
				coletaInpeService, loteRepository, properties, true, 35);
		service.executarBootstrap();

		verify(coletaInpeService, times(1)).executarColetaMensal(eq(mesPassado), any());
	}
}
