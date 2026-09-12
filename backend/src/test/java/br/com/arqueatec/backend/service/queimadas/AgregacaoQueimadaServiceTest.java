package br.com.arqueatec.backend.service.queimadas;

import br.com.arqueatec.backend.domain.queimadas.AgregadoDiarioQueimada;
import br.com.arqueatec.backend.domain.queimadas.FonteQueimada;
import br.com.arqueatec.backend.domain.queimadas.LoteQueimada;
import br.com.arqueatec.backend.domain.queimadas.TipoTerritorio;
import br.com.arqueatec.backend.repository.queimadas.AgregacaoQueimadaQueries;
import br.com.arqueatec.backend.repository.queimadas.AgregadoDiarioQueimadaRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Captor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AgregacaoQueimadaServiceTest {

	@Mock
	private AgregacaoQueimadaQueries queries;

	@Mock
	private AgregadoDiarioQueimadaRepository agregadoRepository;

	@Captor
	private ArgumentCaptor<List<AgregadoDiarioQueimada>> agregadosCaptor;

	private AgregacaoQueimadaService service;
	private LoteQueimada lote;

	@BeforeEach
	void setUp() {
		service = new AgregacaoQueimadaService(queries, agregadoRepository);
		FonteQueimada fonte = FonteQueimada.criar("INPE", "Programa Queimadas", "https://dataserver-coids.inpe.br", "Public", "v1");
		lote = LoteQueimada.iniciar(fonte, LocalDate.of(2026, 8, 1), LocalDate.of(2026, 8, 1), "v1", Instant.now());
	}

	@Test
	void deveRetornarZeroQuandoListaDeFocosVazia() {
		int resultado = service.recalcularParaFocos(List.of(), lote, 1L);
		assertThat(resultado).isZero();
		verifyNoInteractions(queries);
		verifyNoInteractions(agregadoRepository);
	}

	@Test
	void deveRecalcularAgregadosParaDiasCriandoNovosRegistros() {
		LocalDate dia = LocalDate.of(2026, 8, 1);
		Instant deteccao = Instant.parse("2026-08-01T14:30:00Z");

		FocoNormalizado foco = new FocoNormalizado("ID-1", "a".repeat(64), deteccao, "NOAA-20",
				"25", "2507507", "PB", "JP", "Caatinga",
				new BigDecimal("-7.1"), new BigDecimal("-34.8"), 5,
				new BigDecimal("0.8"), new BigDecimal("0.9"), new BigDecimal("20.0"));

		AgregacaoQueimadaQueries.MetricasFocosAgregadas metricaMunicipio =
				new AgregacaoQueimadaQueries.MetricasFocosAgregadas("2507507", 1, new BigDecimal("0.9"), 1,
						new BigDecimal("20.0"), 1, new BigDecimal("0.8"), 1, 5, 1);

		AgregacaoQueimadaQueries.MetricasFocosAgregadas metricaEstado =
				new AgregacaoQueimadaQueries.MetricasFocosAgregadas("25", 1, new BigDecimal("0.9"), 1,
						new BigDecimal("20.0"), 1, new BigDecimal("0.8"), 1, 5, 1);

		AgregacaoQueimadaQueries.MetricasFocosAgregadas metricaBrasil =
				new AgregacaoQueimadaQueries.MetricasFocosAgregadas("BR", 1, new BigDecimal("0.9"), 1,
						new BigDecimal("20.0"), 1, new BigDecimal("0.8"), 1, 5, 1);

		when(queries.agregarMunicipiosNoIntervalo(any(Instant.class), any(Instant.class)))
				.thenReturn(List.of(metricaMunicipio));
		when(queries.agregarEstadosNoIntervalo(any(Instant.class), any(Instant.class)))
				.thenReturn(List.of(metricaEstado));
		when(queries.agregarBrasilNoIntervalo(any(Instant.class), any(Instant.class)))
				.thenReturn(metricaBrasil);

		when(agregadoRepository.findByTipoTerritorioAndTerritorioIbgeAndDataReferencia(any(), any(), any()))
				.thenReturn(Optional.empty());

		int total = service.recalcularParaFocos(List.of(foco), lote, 1L);

		// 1 municipio + 1 estado + 1 brasil = 3
		assertThat(total).isEqualTo(3);

		verify(agregadoRepository).saveAll(agregadosCaptor.capture());
		List<AgregadoDiarioQueimada> salvos = agregadosCaptor.getValue();
		assertThat(salvos).hasSize(3);

		assertThat(salvos).extracting(AgregadoDiarioQueimada::getTipoTerritorio)
				.containsExactly(TipoTerritorio.MUNICIPIO, TipoTerritorio.ESTADO, TipoTerritorio.BRASIL);
		assertThat(salvos).extracting(AgregadoDiarioQueimada::getTerritorioIbge)
				.containsExactly("2507507", "25", "BR");
	}

	@Test
	void deveAtualizarAgregadoExistenteQuandoJaEstiverNoBanco() {
		LocalDate dia = LocalDate.of(2026, 8, 1);

		AgregacaoQueimadaQueries.MetricasFocosAgregadas metricaBrasil =
				new AgregacaoQueimadaQueries.MetricasFocosAgregadas("BR", 10, new BigDecimal("9.0"), 10,
						new BigDecimal("200.0"), 10, new BigDecimal("8.0"), 10, 50, 10);

		when(queries.agregarMunicipiosNoIntervalo(any(Instant.class), any(Instant.class))).thenReturn(List.of());
		when(queries.agregarEstadosNoIntervalo(any(Instant.class), any(Instant.class))).thenReturn(List.of());
		when(queries.agregarBrasilNoIntervalo(any(Instant.class), any(Instant.class))).thenReturn(metricaBrasil);

		AgregadoDiarioQueimada existente = AgregadoDiarioQueimada.criar(lote, TipoTerritorio.BRASIL, "BR", dia,
				2, new BigDecimal("1.0"), 2, new BigDecimal("20.0"), 2, BigDecimal.ZERO, 2, 10, 2, 1L);

		when(agregadoRepository.findByTipoTerritorioAndTerritorioIbgeAndDataReferencia(eq(TipoTerritorio.BRASIL), eq("BR"), eq(dia)))
				.thenReturn(Optional.of(existente));

		int total = service.recalcularAgregadosParaDias(Set.of(dia), lote, 2L);

		assertThat(total).isEqualTo(1);
		verify(agregadoRepository).saveAll(agregadosCaptor.capture());
		AgregadoDiarioQueimada salvo = agregadosCaptor.getValue().get(0);
		assertThat(salvo).isSameAs(existente);
		assertThat(salvo.getFocos()).isEqualTo(10);
		assertThat(salvo.getSomaFrp()).isEqualByComparingTo(new BigDecimal("200.0"));
	}
}
