package br.com.arqueatec.backend.service.queimadas;

import br.com.arqueatec.backend.config.QueimadasProperties;
import br.com.arqueatec.backend.domain.queimadas.FonteQueimada;
import br.com.arqueatec.backend.domain.queimadas.LoteQueimada;
import br.com.arqueatec.backend.domain.queimadas.RetratoQueimada;
import br.com.arqueatec.backend.exception.QueimadasDataUnavailableException;
import br.com.arqueatec.backend.repository.queimadas.FocoQueimadaRepository;
import br.com.arqueatec.backend.repository.queimadas.FocosMapaQueries;
import br.com.arqueatec.backend.repository.queimadas.RetratoQueimadaRepository;
import br.com.arqueatec.backend.web.dto.queimadas.FocosGeoJsonResponse;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.util.unit.DataSize;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.Period;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyDouble;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ConsultaFocosMapaServiceTest {

	@Mock
	private FocoQueimadaRepository focoRepository;

	@Mock
	private FocosMapaQueries mapaQueries;

	@Mock
	private RetratoQueimadaRepository retratoRepository;

	private QueimadasProperties properties;
	private ConsultaFocosMapaService service;
	private RetratoQueimada retrato;

	@BeforeEach
	void setUp() {
		properties = new QueimadasProperties(
				new QueimadasProperties.FonteProperties("https://dataserver-coids.inpe.br", List.of("dataserver-coids.inpe.br")),
				new QueimadasProperties.FonteProperties("https://plataforma.monitorfogo.mapbiomas.org/api", List.of("plataforma.monitorfogo.mapbiomas.org")),
				new QueimadasProperties.SchedulerProperties("0 30 10 * * *", "America/Sao_Paulo"),
				new QueimadasProperties.HttpProperties(Duration.ofSeconds(10), Duration.ofSeconds(60), 2, Duration.ofMillis(10)),
				new QueimadasProperties.RetentionProperties(Period.ofMonths(24), 500),
				new QueimadasProperties.CacheProperties(Duration.ofHours(24), 10_000_000L),
				new QueimadasProperties.LimitsProperties(2000, DataSize.ofMegabytes(1), DataSize.ofKilobytes(256), 14),
				new QueimadasProperties.RateLimitProperties(120, Duration.ofMinutes(1), false)
		);

		service = new ConsultaFocosMapaService(focoRepository, mapaQueries, retratoRepository, properties);

		FonteQueimada fonte = FonteQueimada.criar("INPE", "Programa Queimadas", "https://dataserver-coids.inpe.br", "Public", "v1");
		LoteQueimada lote = LoteQueimada.iniciar(fonte, LocalDate.of(2026, 9, 9), LocalDate.of(2026, 9, 9), "v1", Instant.now());
		lote.publicar(Instant.now());

		retrato = RetratoQueimada.criar(fonte, Instant.now());
		retrato.publicar(lote, LocalDate.of(2026, 9, 9), Instant.now());
	}

	@Test
	void deveRetornarPontosIndividuaisQuandoDentroDoLimiteEZoomDetalhado() {
		when(retratoRepository.buscarPorFonteCodigoComLote("INPE")).thenReturn(Optional.of(retrato));

		when(focoRepository.contarFocosNoBbox(any(), any(), any(), any(), any(), any(), any()))
				.thenReturn(1L);

		FocoQueimadaRepository.FocoPontoProjecao ponto = mock(FocoQueimadaRepository.FocoPontoProjecao.class);
		when(ponto.getId()).thenReturn(10L);
		when(ponto.getIdOrigem()).thenReturn("ORIGEM-1");
		when(ponto.getLatitude()).thenReturn(new BigDecimal("-7.1"));
		when(ponto.getLongitude()).thenReturn(new BigDecimal("-34.8"));
		when(ponto.getSatelite()).thenReturn("NOAA-20");
		when(ponto.getDeteccaoGmt()).thenReturn(Instant.parse("2026-09-09T14:30:00Z"));
		when(ponto.getMunicipioIbge()).thenReturn("2507507");
		when(ponto.getEstadoIbge()).thenReturn("25");

		when(focoRepository.buscarPontosNoBbox(any(), any(), any(), any(), any(), any(), any(), any()))
				.thenReturn(List.of(ponto));

		FocosGeoJsonResponse response = service.consultarFocos("25", 30, 10, "-38.9,-8.4,-34.7,-6.0");

		assertThat(response.tipo()).isEqualTo("FeatureCollection");
		assertThat(response.totalFocos()).isEqualTo(1L);
		assertThat(response.agrupado()).isFalse();
		assertThat(response.features()).hasSize(1);

		var feature = response.features().get(0);
		assertThat(feature.geometry().coordinates()).containsExactly(new BigDecimal("-34.8"), new BigDecimal("-7.1"));
		assertThat(feature.properties().tipo()).isEqualTo("PONTO");
		assertThat(feature.properties().id()).isEqualTo(10L);
		assertThat(feature.properties().satelite()).isEqualTo("NOAA-20");
	}

	@Test
	void deveRetornarAgrupamentoEmGradeQuandoZoomForAfastadoOuMuitosFocos() {
		when(retratoRepository.buscarPorFonteCodigoComLote("INPE")).thenReturn(Optional.of(retrato));

		when(focoRepository.contarFocosNoBbox(any(), any(), any(), any(), any(), any(), any()))
				.thenReturn(5000L);

		FocosMapaQueries.CelulaGrade celula = new FocosMapaQueries.CelulaGrade(
				new BigDecimal("-7.0000"), new BigDecimal("-35.0000"), 45L);

		when(mapaQueries.agruparEmGrade(any(), any(), any(), any(), any(), any(), any(), anyDouble(), anyInt()))
				.thenReturn(List.of(celula));

		FocosGeoJsonResponse response = service.consultarFocos("25", 30, 6, "-38.9,-8.4,-34.7,-6.0");

		assertThat(response.totalFocos()).isEqualTo(5000L);
		assertThat(response.agrupado()).isTrue();
		assertThat(response.features()).hasSize(1);

		var feature = response.features().get(0);
		assertThat(feature.properties().tipo()).isEqualTo("AGRUPAMENTO");
		assertThat(feature.properties().quantidade()).isEqualTo(45L);
	}

	@Test
	void deveLancarQueimadasDataUnavailableQuandoNaoHouverRetrato() {
		when(retratoRepository.buscarPorFonteCodigoComLote("INPE")).thenReturn(Optional.empty());

		assertThatThrownBy(() -> service.consultarFocos("25", 30, 7, "-38.9,-8.4,-34.7,-6.0"))
				.isInstanceOf(QueimadasDataUnavailableException.class);
	}

	@Test
	void deveConsultarMapaComLimitesInclusivosDoPeriodoPersonalizado() {
		when(retratoRepository.buscarPorFonteCodigoComLote("INPE")).thenReturn(Optional.of(retrato));
		when(focoRepository.contarFocosNoBbox(any(), any(), any(), any(), any(), any(), any()))
				.thenReturn(0L);
		when(focoRepository.buscarPontosNoBbox(any(), any(), any(), any(), any(), any(), any(), any()))
				.thenReturn(List.of());

		service.consultarFocos("25", 30, LocalDate.of(2026, 8, 1), LocalDate.of(2026, 8, 31),
				10, "-38.9,-8.4,-34.7,-6.0");

		verify(focoRepository).contarFocosNoBbox(
				any(), any(), any(), any(),
				eq(Instant.parse("2026-08-01T00:00:00Z")),
				eq(Instant.parse("2026-09-01T00:00:00Z")), eq("25"));
	}
}
