package br.com.arqueatec.backend.service.queimadas;

import br.com.arqueatec.backend.domain.queimadas.EstadoRetratoQueimada;
import br.com.arqueatec.backend.domain.queimadas.FonteQueimada;
import br.com.arqueatec.backend.domain.queimadas.LoteQueimada;
import br.com.arqueatec.backend.domain.queimadas.RetratoQueimada;
import br.com.arqueatec.backend.domain.queimadas.TipoTerritorio;
import br.com.arqueatec.backend.exception.QueimadasDataUnavailableException;
import br.com.arqueatec.backend.repository.queimadas.AgregadoDiarioQueimadaRepository;
import br.com.arqueatec.backend.repository.queimadas.RetratoQueimadaRepository;
import br.com.arqueatec.backend.web.dto.queimadas.PainelQueimadasResponse;
import br.com.arqueatec.backend.web.dto.queimadas.TerritoriosQueimadasResponse;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ConsultaPainelQueimadasServiceTest {

	@Mock
	private AgregadoDiarioQueimadaRepository agregadoRepository;

	@Mock
	private RetratoQueimadaRepository retratoRepository;

	@Mock
	private AreaQueimadaMensalService areaQueimadaService;

	private ConsultaPainelQueimadasService service;
	private FonteQueimada fonteInpe;
	private LoteQueimada loteValido;
	private RetratoQueimada retrato;

	@BeforeEach
	void setUp() {
		service = new ConsultaPainelQueimadasService(agregadoRepository, retratoRepository, areaQueimadaService);

		fonteInpe = FonteQueimada.criar("INPE", "Programa Queimadas", "https://dataserver-coids.inpe.br", "Public", "v1");
		loteValido = LoteQueimada.iniciar(fonteInpe, LocalDate.of(2026, 9, 9), LocalDate.of(2026, 9, 9), "v1", Instant.now());
		loteValido.publicar(Instant.now());

		retrato = RetratoQueimada.criar(fonteInpe, Instant.now());
		retrato.publicar(loteValido, LocalDate.of(2026, 9, 9), Instant.now());
	}

	@Test
	void deveLancarQueimadasDataUnavailableQuandoNaoHouverRetratoPublicado() {
		when(retratoRepository.buscarPorFonteCodigoComLote("INPE")).thenReturn(Optional.empty());

		assertThatThrownBy(() -> service.consultarPainel(TipoTerritorio.BRASIL, null, 30))
				.isInstanceOf(QueimadasDataUnavailableException.class);
	}

	@Test
	void deveMontarPainelTerritorialComCalculosPonderadosEArea() {
		when(retratoRepository.buscarPorFonteCodigoComLote("INPE")).thenReturn(Optional.of(retrato));

		// Janela de 30 dias terminando em 2026-09-09 -> inicio = 2026-08-11
		LocalDate inicio = LocalDate.of(2026, 8, 11);
		LocalDate fim = LocalDate.of(2026, 9, 9);

		AgregadoDiarioQueimadaRepository.ResumoAgregadoProjecao resumoAtual =
				mock(AgregadoDiarioQueimadaRepository.ResumoAgregadoProjecao.class);
		when(resumoAtual.getTotalFocos()).thenReturn(321L);
		when(resumoAtual.getSomaRisco()).thenReturn(new BigDecimal("232.87"));
		when(resumoAtual.getAmostrasRisco()).thenReturn(319L);
		when(resumoAtual.getSomaFrp()).thenReturn(new BigDecimal("5223.4"));
		when(resumoAtual.getAmostrasFrp()).thenReturn(287L);
		when(resumoAtual.getSomaPrecipitacao()).thenReturn(new BigDecimal("288.9"));
		when(resumoAtual.getAmostrasPrecipitacao()).thenReturn(321L);
		when(resumoAtual.getSomaDiasSemChuva()).thenReturn(2696L);
		when(resumoAtual.getAmostrasDiasSemChuva()).thenReturn(321L);

		when(agregadoRepository.calcularResumoJanela(eq(TipoTerritorio.ESTADO), eq("25"), eq(inicio), eq(fim)))
				.thenReturn(resumoAtual);

		// Janela anterior: 2026-07-12 a 2026-08-10 (30 dias)
		LocalDate fimAnt = LocalDate.of(2026, 8, 10);
		LocalDate inicioAnt = LocalDate.of(2026, 7, 12);
		AgregadoDiarioQueimadaRepository.ResumoAgregadoProjecao resumoAnt =
				mock(AgregadoDiarioQueimadaRepository.ResumoAgregadoProjecao.class);
		when(resumoAnt.getTotalFocos()).thenReturn(285L);

		when(agregadoRepository.calcularResumoJanela(eq(TipoTerritorio.ESTADO), eq("25"), eq(inicioAnt), eq(fimAnt)))
				.thenReturn(resumoAnt);

		when(areaQueimadaService.consultarAreaNaJanela(eq(TipoTerritorio.ESTADO), eq("25"), eq(inicio), eq(fim)))
				.thenReturn(ResumoAreaMensal.disponivel(new BigDecimal("1603.02"), LocalDate.of(2026, 8, 1),
						LocalDate.of(2026, 8, 31), 1L, "MapBiomas"));

		when(agregadoRepository.findByTipoTerritorioAndTerritorioIbgeAndDataReferenciaBetweenOrderByDataReferenciaDesc(
				eq(TipoTerritorio.ESTADO), eq("25"), eq(inicio), eq(fim))).thenReturn(List.of());

		AgregadoDiarioQueimadaRepository.RankingTerritorioProjecao topMun =
				mock(AgregadoDiarioQueimadaRepository.RankingTerritorioProjecao.class);
		when(topMun.getTerritorioIbge()).thenReturn("2507507");
		when(topMun.getTotalFocos()).thenReturn(14L);
		when(agregadoRepository.buscarRankingMunicipios(eq("25"), eq(inicio), eq(fim), any()))
				.thenReturn(List.of(topMun));

		PainelQueimadasResponse response = service.consultarPainel(TipoTerritorio.ESTADO, "25", 30);

		assertThat(response.territorio().tipo()).isEqualTo(TipoTerritorio.ESTADO);
		assertThat(response.territorio().id()).isEqualTo("25");
		assertThat(response.territorio().nome()).isEqualTo("Paraíba");

		assertThat(response.janela().dias()).isEqualTo(30);
		assertThat(response.janela().inicio()).isEqualTo(inicio);
		assertThat(response.janela().fim()).isEqualTo(fim);

		assertThat(response.focos().total()).isEqualTo(321L);
		assertThat(response.focos().mediaDiaria()).isEqualTo(10.7);
		assertThat(response.focos().variacaoPercentual()).isNotNull();
		assertThat(response.focos().variacaoPercentual()).isGreaterThan(0.0);

		// Medias ponderadas
		assertThat(response.medias().riscoFogo().valor()).isEqualTo(0.73);
		assertThat(response.medias().riscoFogo().amostras()).isEqualTo(319L);
		assertThat(response.medias().frp().valor()).isEqualTo(18.2);
		assertThat(response.medias().precipitacao().valor()).isEqualTo(0.9);
		assertThat(response.medias().diasSemChuva().valor()).isEqualTo(8.4);

		// Area MapBiomas
		assertThat(response.areaQueimada().hectares()).isEqualByComparingTo(new BigDecimal("1603.02"));
		assertThat(response.areaQueimada().fonte()).isEqualTo("MapBiomas");

		// Ranking
		assertThat(response.rankingMunicipios()).hasSize(1);
		assertThat(response.rankingMunicipios().get(0).id()).isEqualTo("2507507");
		assertThat(response.rankingMunicipios().get(0).focos()).isEqualTo(14L);
	}

	@Test
	void deveConsultarAgregadosEstados() {
		when(retratoRepository.buscarPorFonteCodigoComLote("INPE")).thenReturn(Optional.of(retrato));

		AgregadoDiarioQueimadaRepository.RankingTerritorioProjecao pb =
				mock(AgregadoDiarioQueimadaRepository.RankingTerritorioProjecao.class);
		when(pb.getTerritorioIbge()).thenReturn("25");
		when(pb.getTotalFocos()).thenReturn(100L);

		when(agregadoRepository.consolidarEstadosNaJanela(any(), any()))
				.thenReturn(List.of(pb));

		TerritoriosQueimadasResponse response = service.consultarAgregadosEstados(30);

		assertThat(response.itens()).hasSize(1);
		assertThat(response.itens().get(0).id()).isEqualTo("25");
		assertThat(response.itens().get(0).nome()).isEqualTo("Paraíba");
		assertThat(response.itens().get(0).focos()).isEqualTo(100L);
	}

	@Test
	void deveUsarDatasPersonalizadasNosAgregadosTerritoriais() {
		when(retratoRepository.buscarPorFonteCodigoComLote("INPE")).thenReturn(Optional.of(retrato));
		LocalDate inicio = LocalDate.of(2026, 8, 1);
		LocalDate fim = LocalDate.of(2026, 8, 31);
		when(agregadoRepository.consolidarEstadosNaJanela(inicio, fim)).thenReturn(List.of());

		TerritoriosQueimadasResponse response = service.consultarAgregadosEstados(30, inicio, fim);

		assertThat(response.janela().inicio()).isEqualTo(inicio);
		assertThat(response.janela().fim()).isEqualTo(fim);
		verify(agregadoRepository).consolidarEstadosNaJanela(inicio, fim);
	}
}
