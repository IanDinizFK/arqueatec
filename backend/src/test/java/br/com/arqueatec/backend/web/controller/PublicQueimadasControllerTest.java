package br.com.arqueatec.backend.web.controller;

import br.com.arqueatec.backend.config.PropertiesConfig;
import br.com.arqueatec.backend.domain.queimadas.TipoTerritorio;
import br.com.arqueatec.backend.exception.QueimadasDataUnavailableException;
import br.com.arqueatec.backend.exception.QueimadasTileNotFoundException;
import br.com.arqueatec.backend.observability.CorrelationContext;
import br.com.arqueatec.backend.service.queimadas.ConsultaFocosMapaService;
import br.com.arqueatec.backend.service.queimadas.ConsultaPainelQueimadasService;
import br.com.arqueatec.backend.service.queimadas.GeometriaQueimadasService;
import br.com.arqueatec.backend.web.dto.queimadas.FocosGeoJsonResponse;
import br.com.arqueatec.backend.web.dto.queimadas.PainelQueimadasResponse;
import br.com.arqueatec.backend.web.dto.queimadas.TerritoriosQueimadasResponse;
import br.com.arqueatec.backend.web.handler.GlobalExceptionHandler;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.time.Instant;
import java.time.LocalDate;
import java.util.Collections;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = PublicQueimadasController.class)
@AutoConfigureMockMvc(addFilters = false)
@Import({GlobalExceptionHandler.class, PropertiesConfig.class, CorrelationContext.class})
class PublicQueimadasControllerTest {

	@Autowired
	private MockMvc mockMvc;

	@MockitoBean
	private ConsultaPainelQueimadasService painelService;

	@MockitoBean
	private ConsultaFocosMapaService focosService;

	@MockitoBean
	private GeometriaQueimadasService geometriaService;

	@Test
	void deveRetornarPainelConsolidadoComEtagEHeadersSeguros() throws Exception {
		PainelQueimadasResponse response = criarPainelMock();
		when(painelService.consultarPainel(TipoTerritorio.ESTADO, "25", 30)).thenReturn(response);

		MvcResult result = mockMvc.perform(get("/api/v1/public/queimadas/painel")
						.param("tipo", "ESTADO")
						.param("territorioId", "25")
						.param("janelaDias", "30"))
				.andExpect(status().isOk())
				.andExpect(header().exists("ETag"))
				.andExpect(header().string("X-Content-Type-Options", "nosniff"))
				.andExpect(jsonPath("$.territorio.tipo").value("ESTADO"))
				.andExpect(jsonPath("$.territorio.id").value("25"))
				.andExpect(jsonPath("$.focos.total").value(120))
				.andReturn();

		String etag = result.getResponse().getHeader("ETag");
		assertThat(etag).isNotNull();

		// Valida resposta 304 se If-None-Match coincidir
		mockMvc.perform(get("/api/v1/public/queimadas/painel")
						.param("tipo", "ESTADO")
						.param("territorioId", "25")
						.param("janelaDias", "30")
						.header("If-None-Match", etag))
				.andExpect(status().isNotModified())
				.andExpect(header().string("ETag", etag));
	}

	@Test
	void deveEncaminharPeriodoPersonalizadoAoPainel() throws Exception {
		PainelQueimadasResponse response = criarPainelMock();
		LocalDate inicio = LocalDate.of(2026, 8, 1);
		LocalDate fim = LocalDate.of(2026, 8, 31);
		when(painelService.consultarPainel(TipoTerritorio.BRASIL, null, 30, inicio, fim))
				.thenReturn(response);

		mockMvc.perform(get("/api/v1/public/queimadas/painel")
						.param("tipo", "BRASIL")
						.param("dataInicio", "2026-08-01")
						.param("dataFim", "2026-08-31"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.focos.total").value(120));
	}

	@Test
	void deveRetornar503QuandoPainelNaoPossuiRetratoValido() throws Exception {
		when(painelService.consultarPainel(any(), any(), anyInt()))
				.thenThrow(new QueimadasDataUnavailableException("Nenhum lote válido disponível"));

		mockMvc.perform(get("/api/v1/public/queimadas/painel")
						.param("tipo", "BRASIL"))
				.andExpect(status().isServiceUnavailable())
				.andExpect(jsonPath("$.code").value("QUEIMADAS_DATA_UNAVAILABLE"));
	}

	@Test
	void deveListarEstadosComSucesso() throws Exception {
		TerritoriosQueimadasResponse response = new TerritoriosQueimadasResponse(
				new TerritoriosQueimadasResponse.JanelaTerritoriosInfo(LocalDate.of(2026, 8, 11), LocalDate.of(2026, 9, 9)),
				List.of(new TerritoriosQueimadasResponse.ItemTerritorioAgregado("25", "Paraíba", 150L)),
				new TerritoriosQueimadasResponse.AtualizacaoTerritoriosInfo(LocalDate.of(2026, 9, 9), false)
		);
		when(painelService.consultarAgregadosEstados(30)).thenReturn(response);

		mockMvc.perform(get("/api/v1/public/queimadas/territorios/estados")
						.param("janelaDias", "30"))
				.andExpect(status().isOk())
				.andExpect(header().exists("ETag"))
				.andExpect(jsonPath("$.itens[0].id").value("25"))
				.andExpect(jsonPath("$.itens[0].nome").value("Paraíba"))
				.andExpect(jsonPath("$.itens[0].focos").value(150));
	}

	@Test
	void deveListarMunicipiosComSucesso() throws Exception {
		TerritoriosQueimadasResponse response = new TerritoriosQueimadasResponse(
				new TerritoriosQueimadasResponse.JanelaTerritoriosInfo(LocalDate.of(2026, 8, 11), LocalDate.of(2026, 9, 9)),
				List.of(new TerritoriosQueimadasResponse.ItemTerritorioAgregado("2507507", "João Pessoa", 25L)),
				new TerritoriosQueimadasResponse.AtualizacaoTerritoriosInfo(LocalDate.of(2026, 9, 9), false)
		);
		when(painelService.consultarAgregadosMunicipiosDeEstado("25", 30)).thenReturn(response);

		mockMvc.perform(get("/api/v1/public/queimadas/territorios/estados/{estadoId}/municipios", "25")
						.param("janelaDias", "30"))
				.andExpect(status().isOk())
				.andExpect(header().exists("ETag"))
				.andExpect(jsonPath("$.itens[0].id").value("2507507"))
				.andExpect(jsonPath("$.itens[0].nome").value("João Pessoa"))
				.andExpect(jsonPath("$.itens[0].focos").value(25));
	}

	@Test
	void deveConsultarFocosGeoJsonComSucesso() throws Exception {
		FocosGeoJsonResponse geoJson = new FocosGeoJsonResponse(
				"FeatureCollection",
				50L,
				true,
				List.of(FocosGeoJsonResponse.FeatureItem.deAgrupamento(
						java.math.BigDecimal.valueOf(-35.5),
						java.math.BigDecimal.valueOf(-7.2),
						50L
				))
		);
		when(focosService.consultarFocos("25", 30, 7, "-38.0,-8.0,-35.0,-6.0")).thenReturn(geoJson);

		mockMvc.perform(get("/api/v1/public/queimadas/focos")
						.param("estadoId", "25")
						.param("janelaDias", "30")
						.param("zoom", "7")
						.param("bbox", "-38.0,-8.0,-35.0,-6.0"))
				.andExpect(status().isOk())
				.andExpect(header().exists("ETag"))
				.andExpect(jsonPath("$.totalFocos").value(50))
				.andExpect(jsonPath("$.agrupado").value(true))
				.andExpect(jsonPath("$.features[0].geometry.coordinates[0]").value(-35.5));
	}

	@Test
	void deveEntregarTileMvtComHeadersDeCacheEContentTypeCorreto() throws Exception {
		byte[] mvtBytes = new byte[] {0x1a, 0x02, 0x03, 0x04};
		String etag = "\"etag-hash-test\"";
		GeometriaQueimadasService.TileMvt tile = new GeometriaQueimadasService.TileMvt(
				mvtBytes, etag, GeometriaQueimadasService.MIME_MVT
		);
		when(geometriaService.obterTile(0, 0, 0)).thenReturn(tile);

		mockMvc.perform(get("/api/v1/public/queimadas/geometrias/ibge-2024/{z}/{x}/{y}.mvt", 0, 0, 0))
				.andExpect(status().isOk())
				.andExpect(content().contentType(GeometriaQueimadasService.MIME_MVT))
				.andExpect(content().bytes(mvtBytes))
				.andExpect(header().string("ETag", etag))
				.andExpect(header().string("Cache-Control", containsString("immutable")))
				.andExpect(header().string("X-Content-Type-Options", "nosniff"));

		// Valida resposta 304 com If-None-Match
		mockMvc.perform(get("/api/v1/public/queimadas/geometrias/ibge-2024/{z}/{x}/{y}.mvt", 0, 0, 0)
						.header("If-None-Match", etag))
				.andExpect(status().isNotModified())
				.andExpect(header().string("ETag", etag));
	}

	@Test
	void deveRetornar404QuandoTileMvtNaoEncontrado() throws Exception {
		when(geometriaService.obterTile(14, 999, 999))
				.thenThrow(new QueimadasTileNotFoundException(14, 999, 999));

		mockMvc.perform(get("/api/v1/public/queimadas/geometrias/ibge-2024/{z}/{x}/{y}.mvt", 14, 999, 999))
				.andExpect(status().isNotFound())
				.andExpect(jsonPath("$.code").value("TILE_NOT_FOUND"));
	}

	@Test
	void deveRetornar404QuandoTerritorioNaoEncontrado() throws Exception {
		when(painelService.consultarPainel(TipoTerritorio.ESTADO, "99", 30))
				.thenThrow(new br.com.arqueatec.backend.exception.QueimadasTerritorioNotFoundException("Estado 99 não encontrado"));

		mockMvc.perform(get("/api/v1/public/queimadas/painel")
						.param("tipo", "ESTADO")
						.param("territorioId", "99")
						.param("janelaDias", "30"))
				.andExpect(status().isNotFound())
				.andExpect(jsonPath("$.code").value("TERRITORIO_NOT_FOUND"));
	}

	@Test
	void deveRetornar400QuandoParametroForInvalido() throws Exception {
		when(painelService.consultarPainel(any(), any(), anyInt()))
				.thenThrow(new IllegalArgumentException("Janela temporal inválida: 45"));

		mockMvc.perform(get("/api/v1/public/queimadas/painel")
						.param("tipo", "BRASIL")
						.param("janelaDias", "45"))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.code").value("INVALID_PARAMETER"))
				.andExpect(jsonPath("$.message", containsString("Janela temporal inválida")));
	}

	@Test
	void deveRetornar413QuandoTileMvtUltrapassar256KiB() throws Exception {
		when(geometriaService.obterTile(5, 10, 10))
				.thenThrow(new br.com.arqueatec.backend.exception.QueimadasResponseLimitExceededException("Tile excede 256 KiB"));

		mockMvc.perform(get("/api/v1/public/queimadas/geometrias/ibge-2024/{z}/{x}/{y}.mvt", 5, 10, 10))
				.andExpect(status().isPayloadTooLarge())
				.andExpect(jsonPath("$.code").value("RESPONSE_LIMIT_EXCEEDED"));
	}

	@Test
	void deveRetornarPainelComSinalizacaoDeDesatualizadoQuandoStale() throws Exception {
		PainelQueimadasResponse responseStale = new PainelQueimadasResponse(
				new PainelQueimadasResponse.TerritorioInfo(TipoTerritorio.BRASIL, "BR", "Brasil"),
				new PainelQueimadasResponse.JanelaInfo(30, LocalDate.of(2026, 8, 11), LocalDate.of(2026, 9, 9)),
				new PainelQueimadasResponse.AtualizacaoInfo(LocalDate.of(2026, 9, 7), Instant.now().minusSeconds(100000), true),
				new PainelQueimadasResponse.FocosResumo(500L, 16.6, 50.0),
				new PainelQueimadasResponse.MediasAmbientais(
						PainelQueimadasResponse.MetricaMedia.indisponivel("índice", "sem dados"),
						PainelQueimadasResponse.MetricaMedia.indisponivel("MW", "sem dados"),
						PainelQueimadasResponse.MetricaMedia.indisponivel("mm", "sem dados"),
						PainelQueimadasResponse.MetricaMedia.indisponivel("dias", "sem dados")
				),
				PainelQueimadasResponse.AreaQueimadaResumo.indisponivel("MapBiomas indisponível"),
				Collections.emptyList(),
				Collections.emptyList(),
				PainelQueimadasResponse.MetodologiaInfo.padrao()
		);
		when(painelService.consultarPainel(TipoTerritorio.BRASIL, null, 30)).thenReturn(responseStale);

		mockMvc.perform(get("/api/v1/public/queimadas/painel")
						.param("tipo", "BRASIL")
						.param("janelaDias", "30"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.atualizacao.desatualizado").value(true));
	}

	@Test
	void deveRetornar200ComZeroFocosSemErros() throws Exception {
		FocosGeoJsonResponse vazio = new FocosGeoJsonResponse(
				"FeatureCollection", 0L, false, Collections.emptyList()
		);
		when(focosService.consultarFocos("25", 30, 10, null)).thenReturn(vazio);

		mockMvc.perform(get("/api/v1/public/queimadas/focos")
						.param("estadoId", "25")
						.param("janelaDias", "30")
						.param("zoom", "10"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.totalFocos").value(0))
				.andExpect(jsonPath("$.agrupado").value(false))
				.andExpect(jsonPath("$.features").isEmpty());
	}

	@Test
	void deveConsultarFocosLimitadosA2000Features() throws Exception {
		java.util.List<FocosGeoJsonResponse.FeatureItem> features = java.util.stream.IntStream.range(0, 2000)
				.mapToObj(i -> FocosGeoJsonResponse.FeatureItem.dePonto(
						java.math.BigDecimal.valueOf(-35.0 - (i * 0.0001)),
						java.math.BigDecimal.valueOf(-7.0 - (i * 0.0001)),
						(long) i,
						"ORIG-" + i,
						"AQUA_M-T",
						Instant.now(),
						"2507507",
						"25"
				))
				.toList();

		FocosGeoJsonResponse responseLimite = new FocosGeoJsonResponse(
				"FeatureCollection", 2000L, false, features
		);
		when(focosService.consultarFocos("25", 30, 12, null)).thenReturn(responseLimite);

		mockMvc.perform(get("/api/v1/public/queimadas/focos")
						.param("estadoId", "25")
						.param("janelaDias", "30")
						.param("zoom", "12"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.totalFocos").value(2000))
				.andExpect(jsonPath("$.agrupado").value(false))
				.andExpect(jsonPath("$.features.length()").value(2000));
	}

	private PainelQueimadasResponse criarPainelMock() {
		return new PainelQueimadasResponse(
				new PainelQueimadasResponse.TerritorioInfo(TipoTerritorio.ESTADO, "25", "Paraíba"),
				new PainelQueimadasResponse.JanelaInfo(30, LocalDate.of(2026, 8, 11), LocalDate.of(2026, 9, 9)),
				new PainelQueimadasResponse.AtualizacaoInfo(LocalDate.of(2026, 9, 9), Instant.now(), false),
				new PainelQueimadasResponse.FocosResumo(120L, 4.0, 10.5),
				new PainelQueimadasResponse.MediasAmbientais(
						PainelQueimadasResponse.MetricaMedia.disponivel(0.7, "indice", 120L),
						PainelQueimadasResponse.MetricaMedia.disponivel(18.5, "MW", 110L),
						PainelQueimadasResponse.MetricaMedia.disponivel(0.5, "mm", 120L),
						PainelQueimadasResponse.MetricaMedia.disponivel(7.0, "dias", 120L)
				),
				PainelQueimadasResponse.AreaQueimadaResumo.disponivel(java.math.BigDecimal.valueOf(1500.0), LocalDate.of(2026, 8, 1), LocalDate.of(2026, 8, 31), "MapBiomas"),
				Collections.emptyList(),
				List.of(new PainelQueimadasResponse.RankingMunicipioItem("2507507", "João Pessoa", 25L)),
				PainelQueimadasResponse.MetodologiaInfo.padrao()
		);
	}
}
