package br.com.arqueatec.backend.service.queimadas;

import br.com.arqueatec.backend.domain.queimadas.AreaMensalQueimada;
import br.com.arqueatec.backend.domain.queimadas.FonteQueimada;
import br.com.arqueatec.backend.domain.queimadas.LoteQueimada;
import br.com.arqueatec.backend.domain.queimadas.RetratoQueimada;
import br.com.arqueatec.backend.domain.queimadas.TipoTerritorio;
import br.com.arqueatec.backend.integration.queimadas.mapbiomas.MapBiomasAreaRecord;
import br.com.arqueatec.backend.integration.queimadas.mapbiomas.MapBiomasClient;
import br.com.arqueatec.backend.repository.queimadas.AreaMensalQueimadaRepository;
import br.com.arqueatec.backend.repository.queimadas.FonteQueimadaRepository;
import br.com.arqueatec.backend.repository.queimadas.LoteQueimadaRepository;
import br.com.arqueatec.backend.repository.queimadas.RetratoQueimadaRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AreaQueimadaMensalServiceTest {

	@Mock
	private MapBiomasClient mapBiomasClient;

	@Mock
	private AreaMensalQueimadaRepository areaRepository;

	@Mock
	private LoteQueimadaRepository loteRepository;

	@Mock
	private RetratoQueimadaRepository retratoRepository;

	@Mock
	private FonteQueimadaRepository fonteRepository;

	private AreaQueimadaMensalService service;
	private FonteQueimada fonteMapBiomas;

	@BeforeEach
	void setUp() {
		service = new AreaQueimadaMensalService(mapBiomasClient, areaRepository, loteRepository,
				retratoRepository, fonteRepository);

		fonteMapBiomas = FonteQueimada.criar("MAPBIOMAS", "MapBiomas Fogo",
				"https://plataforma.monitorfogo.mapbiomas.org/api", "CC BY 4.0", "v1");
	}

	@Test
	void deveSincronizarCompetenciaComSucessoEAtualizarRetrato() {
		LocalDate competencia = LocalDate.of(2026, 7, 1);
		when(fonteRepository.findByCodigo("MAPBIOMAS")).thenReturn(Optional.of(fonteMapBiomas));

		when(areaRepository.findByTipoTerritorioAndTerritorioIbgeAndCompetencia(TipoTerritorio.BRASIL, "BR", competencia))
				.thenReturn(Optional.empty());

		MapBiomasAreaRecord rec = new MapBiomasAreaRecord(TipoTerritorio.BRASIL, "BR", competencia, new BigDecimal("1000.5"));
		when(mapBiomasClient.consultarAreasMensais(competencia)).thenReturn(List.of(rec));

		when(loteRepository.save(any(LoteQueimada.class))).thenAnswer(inv -> inv.getArgument(0));
		when(retratoRepository.findByFonteId(fonteMapBiomas.getId())).thenReturn(Optional.empty());

		int sincronizados = service.sincronizarCompetencia(competencia, 1L);

		assertThat(sincronizados).isEqualTo(1);
		verify(areaRepository).saveAll(anyList());
		verify(loteRepository, org.mockito.Mockito.atLeastOnce()).save(any(LoteQueimada.class));
		verify(retratoRepository).save(any(RetratoQueimada.class));
	}

	@Test
	void deveGarantirIdempotenciaNaoChamandoApiSeCompetenciaJaPersistida() {
		LocalDate competencia = LocalDate.of(2026, 7, 1);
		when(fonteRepository.findByCodigo("MAPBIOMAS")).thenReturn(Optional.of(fonteMapBiomas));

		AreaMensalQueimada existente = mock(AreaMensalQueimada.class);
		when(areaRepository.findByTipoTerritorioAndTerritorioIbgeAndCompetencia(TipoTerritorio.BRASIL, "BR", competencia))
				.thenReturn(Optional.of(existente));

		int sincronizados = service.sincronizarCompetencia(competencia, 1L);

		assertThat(sincronizados).isZero();
		verify(mapBiomasClient, never()).consultarAreasMensais(any());
		verify(areaRepository, never()).saveAll(anyList());
	}

	@Test
	void deveRetornarIndisponivelQuandoJanelaNaoContemMesCompleto() {
		// Janela de 15 dias no meio de agosto: nenhum mês completo contido
		LocalDate inicio = LocalDate.of(2026, 8, 10);
		LocalDate fim = LocalDate.of(2026, 8, 25);

		ResumoAreaMensal resumo = service.consultarAreaNaJanela(TipoTerritorio.ESTADO, "25", inicio, fim);

		assertThat(resumo.isDisponivel()).isFalse();
		assertThat(resumo.hectares()).isNull();
		assertThat(resumo.motivoIndisponibilidade()).contains("Nenhum mês completo");
		verify(areaRepository, never()).somarHectaresNaJanela(any(), any(), any(), any());
	}

	@Test
	void deveRetornarIndisponivelQuandoMesCompletoContidoNaoEstaNoBanco() {
		// Janela de 2026-06-01 a 2026-08-31 contém junho, julho e agosto
		LocalDate inicio = LocalDate.of(2026, 6, 1);
		LocalDate fim = LocalDate.of(2026, 8, 31);

		AreaMensalQueimadaRepository.SomaAreaMensalProjecao projecaoVazia =
				mock(AreaMensalQueimadaRepository.SomaAreaMensalProjecao.class);
		when(projecaoVazia.getMesesContidos()).thenReturn(0L);

		when(areaRepository.somarHectaresNaJanela(eq(TipoTerritorio.ESTADO), eq("25"),
				eq(LocalDate.of(2026, 6, 1)), eq(LocalDate.of(2026, 8, 1))))
				.thenReturn(projecaoVazia);
		when(mapBiomasClient.consultarMesesDisponiveis(2026)).thenReturn(List.of());

		ResumoAreaMensal resumo = service.consultarAreaNaJanela(TipoTerritorio.ESTADO, "25", inicio, fim);

		assertThat(resumo.isDisponivel()).isFalse();
		assertThat(resumo.motivoIndisponibilidade()).contains("ainda não publicou");
	}

	@Test
	void deveConsultarFonteOficialQuandoHistoricoPersistidoAindaEstaVazio() {
		LocalDate inicio = LocalDate.of(2026, 5, 15);
		LocalDate fim = LocalDate.of(2026, 9, 12);
		AreaMensalQueimadaRepository.SomaAreaMensalProjecao projecaoVazia =
				mock(AreaMensalQueimadaRepository.SomaAreaMensalProjecao.class);
		when(projecaoVazia.getMesesContidos()).thenReturn(0L);
		when(areaRepository.somarHectaresNaJanela(eq(TipoTerritorio.MUNICIPIO), eq("5103403"),
				eq(LocalDate.of(2026, 6, 1)), eq(LocalDate.of(2026, 8, 1))))
				.thenReturn(projecaoVazia);
		when(mapBiomasClient.consultarMesesDisponiveis(2026)).thenReturn(List.of(1, 2, 3, 4, 5, 6, 7));
		when(mapBiomasClient.consultarAreaNoPeriodo(
				TipoTerritorio.MUNICIPIO, "5103403", 2026, 6, 7))
				.thenReturn(Optional.of(new BigDecimal("2450.75")));

		ResumoAreaMensal resumo = service.consultarAreaNaJanela(
				TipoTerritorio.MUNICIPIO, "5103403", inicio, fim);

		assertThat(resumo.isDisponivel()).isTrue();
		assertThat(resumo.hectares()).isEqualByComparingTo("2450.75");
		assertThat(resumo.inicio()).isEqualTo(LocalDate.of(2026, 6, 1));
		assertThat(resumo.fim()).isEqualTo(LocalDate.of(2026, 7, 31));
		assertThat(resumo.mesesContidos()).isEqualTo(2L);
	}

	@Test
	void deveCalcularSomaComSucessoParaMesesCompletosContidos() {
		// Janela de 2026-06-01 a 2026-08-31
		LocalDate inicio = LocalDate.of(2026, 6, 1);
		LocalDate fim = LocalDate.of(2026, 8, 31);

		AreaMensalQueimadaRepository.SomaAreaMensalProjecao projecao =
				mock(AreaMensalQueimadaRepository.SomaAreaMensalProjecao.class);
		when(projecao.getTotalHectares()).thenReturn(new BigDecimal("1603.02"));
		when(projecao.getPrimeiraCompetencia()).thenReturn(LocalDate.of(2026, 6, 1));
		when(projecao.getUltimaCompetencia()).thenReturn(LocalDate.of(2026, 8, 1));
		when(projecao.getMesesContidos()).thenReturn(3L);

		when(areaRepository.somarHectaresNaJanela(eq(TipoTerritorio.ESTADO), eq("25"),
				eq(LocalDate.of(2026, 6, 1)), eq(LocalDate.of(2026, 8, 1))))
				.thenReturn(projecao);

		ResumoAreaMensal resumo = service.consultarAreaNaJanela(TipoTerritorio.ESTADO, "25", inicio, fim);

		assertThat(resumo.isDisponivel()).isTrue();
		assertThat(resumo.hectares()).isEqualByComparingTo(new BigDecimal("1603.02"));
		assertThat(resumo.inicio()).isEqualTo(LocalDate.of(2026, 6, 1));
		assertThat(resumo.fim()).isEqualTo(LocalDate.of(2026, 8, 31));
		assertThat(resumo.mesesContidos()).isEqualTo(3L);
		assertThat(resumo.fonte()).isEqualTo("MapBiomas");
	}
}
