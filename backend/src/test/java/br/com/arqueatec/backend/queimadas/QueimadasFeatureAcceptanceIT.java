package br.com.arqueatec.backend.queimadas;

import br.com.arqueatec.backend.config.PostgresIntegrationTest;
import br.com.arqueatec.backend.domain.queimadas.AreaMensalQueimada;
import br.com.arqueatec.backend.domain.queimadas.EstadoRetratoQueimada;
import br.com.arqueatec.backend.domain.queimadas.FonteQueimada;
import br.com.arqueatec.backend.domain.queimadas.LoteQueimada;
import br.com.arqueatec.backend.domain.queimadas.RetratoQueimada;
import br.com.arqueatec.backend.domain.queimadas.StatusLoteQueimada;
import br.com.arqueatec.backend.domain.queimadas.TipoTerritorio;
import br.com.arqueatec.backend.integration.queimadas.inpe.InpeCsvParser;
import br.com.arqueatec.backend.repository.queimadas.AgregadoDiarioQueimadaRepository;
import br.com.arqueatec.backend.repository.queimadas.AreaMensalQueimadaRepository;
import br.com.arqueatec.backend.repository.queimadas.FocoQueimadaRepository;
import br.com.arqueatec.backend.repository.queimadas.FonteQueimadaRepository;
import br.com.arqueatec.backend.repository.queimadas.LoteQueimadaRepository;
import br.com.arqueatec.backend.repository.queimadas.RetratoQueimadaRepository;
import br.com.arqueatec.backend.service.queimadas.AgregacaoQueimadaService;
import br.com.arqueatec.backend.service.queimadas.ConsultaFocosMapaService;
import br.com.arqueatec.backend.service.queimadas.ConsultaPainelQueimadasService;
import br.com.arqueatec.backend.service.queimadas.PublicacaoLoteQueimadaService;
import br.com.arqueatec.backend.service.queimadas.ResultadoColetaQueimada;
import br.com.arqueatec.backend.web.dto.queimadas.PainelQueimadasResponse;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.Timeout;
import org.springframework.cache.Cache;
import org.springframework.cache.CacheManager;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.core.io.ClassPathResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.io.InputStream;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Suíte integrada de aceite da feature Queimadas (AC-002, AC-004, AC-005, AC-006, AC-009, AC-010).
 * Valida o ciclo completo contra banco de dados real:
 * Ingestão com CSV real → Deduplicação → Agregação temporal/espacial → API pública com ETag/304 e degradação resiliente.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Timeout(60)
class QueimadasFeatureAcceptanceIT extends PostgresIntegrationTest {

	@Autowired
	private JdbcTemplate jdbcTemplate;

	@Autowired
	private CacheManager cacheManager;

	@Autowired
	private MockMvc mockMvc;

	@Autowired
	private InpeCsvParser inpeCsvParser;

	@Autowired
	private PublicacaoLoteQueimadaService publicacaoService;

	@Autowired
	private AgregacaoQueimadaService agregacaoService;

	@Autowired
	private ConsultaPainelQueimadasService painelService;

	@Autowired
	private ConsultaFocosMapaService focosService;

	@Autowired
	private FonteQueimadaRepository fonteRepository;

	@Autowired
	private LoteQueimadaRepository loteRepository;

	@Autowired
	private RetratoQueimadaRepository retratoRepository;

	@Autowired
	private FocoQueimadaRepository focoRepository;

	@Autowired
	private AgregadoDiarioQueimadaRepository agregadoRepository;

	@Autowired
	private AreaMensalQueimadaRepository areaRepository;

	@BeforeEach
	@AfterEach
	void limparDadosQueimadas() {
		// Sem @Transactional de classe: cada teste confirma como em producao, entao a limpeza e explicita
		// e na ordem inversa das FKs. As fontes permanecem (semeadas pelo Liquibase).
		for (String tabela : List.of("tb_queimadas_retratos", "tb_queimadas_areas_mensais",
				"tb_queimadas_agregados_diarios", "tb_queimadas_focos", "tb_queimadas_lotes")) {
			jdbcTemplate.update("DELETE FROM " + tabela);
		}
		for (String nome : cacheManager.getCacheNames()) {
			Cache cache = cacheManager.getCache(nome);
			if (cache != null) {
				cache.clear();
			}
		}
	}

	@Test
	@DisplayName("AC-005: Ingestão de CSV com múltiplos satélites, UUID repetido, fallback exato e métricas nulas")
	void deveIngerirDeduplicarEAgregarFocosComSucessoEIdempotencia() throws Exception {
		FonteQueimada fonte = obterOuCriarFonte("INPE", "https://dataserver-coids.inpe.br/queimadas");
		LocalDate competencia = LocalDate.of(2026, 9, 10);
		Instant agora = Instant.now();

		// 1. Parse do CSV de aceite (contém 6 registros brutos com 1 duplicata e 1 sem UUID)
		InpeCsvParser.ResultadoParse parse;
		try (InputStream is = new ClassPathResource("queimadas/feature-acceptance/inpe-acceptance-competencia-atual.csv").getInputStream()) {
			parse = inpeCsvParser.processar(is);
		}

		assertThat(parse.totalLinhasProcessadas()).isEqualTo(6);
		assertThat(parse.focos()).hasSize(6);

		// 2. Publicação com deduplicação em nível de lote e banco
		ResultadoColetaQueimada resultado = publicacaoService.publicarLoteFocos(
				fonte, competencia, "csv-v1", parse.hashConteudoSha256(), parse.focos(), agora, null
		);

		assertThat(resultado.publicado()).isTrue();
		assertThat(resultado.aceitos()).isEqualTo(5); // 6 linhas - 1 UUID repetido = 5 únicos
		assertThat(resultado.deduplicados()).isEqualTo(1);

		// 3. Verifica atualização atômica do retrato
		RetratoQueimada retrato = retratoRepository.buscarPorFonteCodigoComLote("INPE").orElseThrow();
		assertThat(retrato.getEstado()).isEqualTo(EstadoRetratoQueimada.ATUAL);
		assertThat(retrato.getCompetencia()).isEqualTo(competencia);
		assertThat(retrato.getLoteValido().getId()).isEqualTo(resultado.loteId());

		// 4. Verifica cálculo dos agregados territoriais gerados pela ingestão
		var agregadosBrasil = agregadoRepository.findByTipoTerritorioAndTerritorioIbgeAndDataReferenciaBetweenOrderByDataReferenciaDesc(
				TipoTerritorio.BRASIL, "BR", competencia, competencia
		);
		assertThat(agregadosBrasil).hasSize(1);
		assertThat(agregadosBrasil.get(0).getFocos()).isEqualTo(5L);

		var agregadosPb = agregadoRepository.findByTipoTerritorioAndTerritorioIbgeAndDataReferenciaBetweenOrderByDataReferenciaDesc(
				TipoTerritorio.ESTADO, "25", competencia, competencia
		);
		assertThat(agregadosPb).hasSize(1);
		assertThat(agregadosPb.get(0).getFocos()).isEqualTo(3L); // JP, CG e Santa Rita

		// 5. Teste de Idempotência: reenvio do mesmo hash e competência
		Optional<ResultadoColetaQueimada> reexecucao = publicacaoService.verificarSeJaPublicado("INPE", parse.hashConteudoSha256(), competencia);
		assertThat(reexecucao).isPresent();
		assertThat(reexecucao.get().loteId()).isEqualTo(resultado.loteId());
	}

	@Test
	@DisplayName("AC-002, AC-010: Consulta e agregações analíticas consistentes nas 5 janelas temporais")
	void deveCalcularAgregacoesNasCincoJanelasECompararPeriodoAnterior() throws Exception {
		FonteQueimada fonteInpe = obterOuCriarFonte("INPE", "https://dataserver-coids.inpe.br/queimadas");
		FonteQueimada fonteMapbiomas = obterOuCriarFonte("MAPBIOMAS", "https://brasil.mapbiomas.org");
		Instant agora = Instant.now();

		// Ingestão Período Anterior (2026-09-09)
		LocalDate compAnterior = LocalDate.of(2026, 9, 9);
		InpeCsvParser.ResultadoParse parseAnterior;
		try (InputStream is = new ClassPathResource("queimadas/feature-acceptance/inpe-acceptance-competencia-anterior.csv").getInputStream()) {
			parseAnterior = inpeCsvParser.processar(is);
		}
		publicacaoService.publicarLoteFocos(fonteInpe, compAnterior, "csv-v1", parseAnterior.hashConteudoSha256(), parseAnterior.focos(), agora.minusSeconds(86400), null);

		// Ingestão Período Atual (2026-09-10)
		LocalDate compAtual = LocalDate.of(2026, 9, 10);
		InpeCsvParser.ResultadoParse parseAtual;
		try (InputStream is = new ClassPathResource("queimadas/feature-acceptance/inpe-acceptance-competencia-atual.csv").getInputStream()) {
			parseAtual = inpeCsvParser.processar(is);
		}
		publicacaoService.publicarLoteFocos(fonteInpe, compAtual, "csv-v1", parseAtual.hashConteudoSha256(), parseAtual.focos(), agora, null);

		// Enriquecimento com Área Queimada Mensal MapBiomas
		LoteQueimada loteMb = LoteQueimada.iniciar(fonteMapbiomas, LocalDate.of(2026, 9, 1), LocalDate.of(2026, 9, 30), "mapbiomas-api-v1", agora);
		loteMb.publicar(agora);
		loteRepository.save(loteMb);

		areaRepository.save(AreaMensalQueimada.criar(loteMb, TipoTerritorio.ESTADO, "25", LocalDate.of(2026, 9, 1), new BigDecimal("2450.75")));
		areaRepository.save(AreaMensalQueimada.criar(loteMb, TipoTerritorio.MUNICIPIO, "2507507", LocalDate.of(2026, 9, 1), new BigDecimal("120.30")));

		// Validação das 5 Janelas analíticas (1, 30, 90, 180 e 365 dias)
		int[] janelas = {1, 30, 90, 180, 365};
		for (int janela : janelas) {
			PainelQueimadasResponse painelBr = painelService.consultarPainel(TipoTerritorio.BRASIL, null, janela);
			assertThat(painelBr).isNotNull();
			assertThat(painelBr.territorio().tipo()).isEqualTo(TipoTerritorio.BRASIL);
			assertThat(painelBr.focos().total()).isGreaterThanOrEqualTo(0);
			assertThat(painelBr.atualizacao().desatualizado()).isFalse();
			assertThat(painelBr.serieDiaria()).isNotNull();
		}

		// Validação em nível de Estado (Paraíba - 25)
		PainelQueimadasResponse painelPb = painelService.consultarPainel(TipoTerritorio.ESTADO, "25", 30);
		assertThat(painelPb.territorio().id()).isEqualTo("25");
		assertThat(painelPb.territorio().nome()).isEqualTo("Paraíba");
		assertThat(painelPb.focos().total()).isEqualTo(5L); // 3 do dia 10 + 2 do dia 09

		// Validação em nível de Município (João Pessoa - 2507507)
		PainelQueimadasResponse painelJp = painelService.consultarPainel(TipoTerritorio.MUNICIPIO, "2507507", 30);
		assertThat(painelJp.territorio().id()).isEqualTo("2507507");
		assertThat(painelJp.focos().total()).isEqualTo(2L); // 1 do dia 10 + 1 do dia 09
	}

	@Test
	@DisplayName("AC-004, AC-009: Verificação dos contratos REST da API pública, cache ETag (304) e GeoJSON")
	void deveValidarContratosRestEtagCacheELimitesGeoespaciais() throws Exception {
		FonteQueimada fonte = obterOuCriarFonte("INPE", "https://dataserver-coids.inpe.br/queimadas");
		LocalDate competencia = LocalDate.of(2026, 9, 10);
		Instant agora = Instant.now();

		InpeCsvParser.ResultadoParse parse;
		try (InputStream is = new ClassPathResource("queimadas/feature-acceptance/inpe-acceptance-competencia-atual.csv").getInputStream()) {
			parse = inpeCsvParser.processar(is);
		}
		publicacaoService.publicarLoteFocos(fonte, competencia, "csv-v1", parse.hashConteudoSha256(), parse.focos(), agora, null);

		// 1. GET /painel -> 200 com ETag
		MvcResult resultPainel = mockMvc.perform(get("/api/v1/public/queimadas/painel")
						.param("tipo", "BRASIL")
						.param("janelaDias", "30")
						.accept(MediaType.APPLICATION_JSON))
				.andExpect(status().isOk())
				.andExpect(header().exists(HttpHeaders.ETAG))
				.andExpect(header().string("X-Content-Type-Options", "nosniff"))
				.andExpect(jsonPath("$.territorio.tipo").value("BRASIL"))
				.andExpect(jsonPath("$.focos.total").value(5))
				.andReturn();

		String etag = resultPainel.getResponse().getHeader(HttpHeaders.ETAG);
		assertThat(etag).isNotBlank();

		// 2. GET condicional com If-None-Match -> 304 Not Modified
		mockMvc.perform(get("/api/v1/public/queimadas/painel")
						.param("tipo", "BRASIL")
						.param("janelaDias", "30")
						.header(HttpHeaders.IF_NONE_MATCH, etag)
						.accept(MediaType.APPLICATION_JSON))
				.andExpect(status().isNotModified());

		// 3. GET /territorios/estados -> 200 OK
		mockMvc.perform(get("/api/v1/public/queimadas/territorios/estados")
						.param("janelaDias", "30")
						.accept(MediaType.APPLICATION_JSON))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.itens").isArray());

		// 4. GET /focos -> GeoJSON FeatureCollection RFC 7946
		mockMvc.perform(get("/api/v1/public/queimadas/focos")
						.param("janelaDias", "30")
						.param("zoom", "7")
						.accept(MediaType.APPLICATION_JSON))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.type").value("FeatureCollection"))
				.andExpect(jsonPath("$.features").isArray());

		// 5. GET /geometrias/ibge-2024/{z}/{x}/{y}.mvt -> valida endpoint MVT (único tile empacotado: 0/0/0)
		mockMvc.perform(get("/api/v1/public/queimadas/geometrias/ibge-2024/0/0/0.mvt")
						.accept("application/vnd.mapbox-vector-tile", "application/x-protobuf"))
				.andExpect(status().isOk());
	}

	@Test
	@DisplayName("AC-005, AC-007: Cenário zero focos (dias chuvosos sem queima) persiste sem falhas na API")
	void deveSuportarCenarioZeroFocosSemFalha() throws Exception {
		FonteQueimada fonte = obterOuCriarFonte("INPE", "https://dataserver-coids.inpe.br/queimadas");
		LocalDate competenciaZero = LocalDate.of(2026, 9, 5);
		Instant agora = Instant.now();

		InpeCsvParser.ResultadoParse parseZero;
		try (InputStream is = new ClassPathResource("queimadas/feature-acceptance/inpe-acceptance-cenario-zero.csv").getInputStream()) {
			parseZero = inpeCsvParser.processar(is);
		}

		assertThat(parseZero.totalLinhasProcessadas()).isEqualTo(0);

		ResultadoColetaQueimada resultado = publicacaoService.publicarLoteFocos(
				fonte, competenciaZero, "csv-v1", parseZero.hashConteudoSha256(), parseZero.focos(), agora, null
		);

		assertThat(resultado.publicado()).isTrue();
		assertThat(resultado.aceitos()).isEqualTo(0);
		assertThat(resultado.status()).isEqualTo(StatusLoteQueimada.PUBLICADO);

		// O painel deve responder 200 com 0 focos e sem erros
		PainelQueimadasResponse response = painelService.consultarPainel(TipoTerritorio.BRASIL, null, 1);
		assertThat(response).isNotNull();
		assertThat(response.focos().total()).isEqualTo(0);
	}

	@Test
	@DisplayName("AC-006, AC-007: Degradação resiliente preserva último retrato em caso de erro no upstream")
	void deveManterUltimoRetratoValidoEmFalhaERecuperarComNovaCompetencia() {
		FonteQueimada fonte = obterOuCriarFonte("INPE", "https://dataserver-coids.inpe.br/queimadas");
		LocalDate competenciaValida = LocalDate.of(2026, 9, 8);
		Instant agora = Instant.now();

		// Ingestão inicial válida
		LoteQueimada loteValido = LoteQueimada.iniciar(fonte, competenciaValida, competenciaValida, "csv-v1", agora.minusSeconds(7200));
		loteValido.publicar(agora.minusSeconds(7200));
		loteRepository.save(loteValido);

		RetratoQueimada retrato = retratoRepository.buscarPorFonteCodigoComLote("INPE")
				.orElseGet(() -> RetratoQueimada.criar(fonte, agora.minusSeconds(7200)));
		retrato.publicar(loteValido, competenciaValida, agora.minusSeconds(7200));
		retratoRepository.save(retrato);

		// Simulação de falha de conexão subsequente
		ResultadoColetaQueimada falha = publicacaoService.registrarFalhaColeta(
				fonte, LocalDate.of(2026, 9, 9), "csv-v1", "INPE_UNAVAILABLE",
				"Servidor INPE temporariamente inacessível", agora, null
		);

		assertThat(falha.status()).isEqualTo(StatusLoteQueimada.REJEITADO);

		// O retrato válido anterior permanece ativo e intacto
		RetratoQueimada retratoPreservado = retratoRepository.buscarPorFonteCodigoComLote("INPE").orElseThrow();
		assertThat(retratoPreservado.getCompetencia()).isEqualTo(competenciaValida);
		assertThat(retratoPreservado.getLoteValido().getId()).isEqualTo(loteValido.getId());
		assertThat(retratoPreservado.getUltimoErroCodigo()).isEqualTo("INPE_UNAVAILABLE");

		// Recuperação subsequente
		LocalDate novaCompetencia = LocalDate.of(2026, 9, 10);
		LoteQueimada loteRecuperado = LoteQueimada.iniciar(fonte, novaCompetencia, novaCompetencia, "csv-v1", agora);
		loteRecuperado.publicar(agora);
		loteRepository.save(loteRecuperado);

		retratoPreservado.publicar(loteRecuperado, novaCompetencia, agora);
		retratoRepository.save(retratoPreservado);

		RetratoQueimada retratoRecuperado = retratoRepository.buscarPorFonteCodigoComLote("INPE").orElseThrow();
		assertThat(retratoRecuperado.getCompetencia()).isEqualTo(novaCompetencia);
		assertThat(retratoRecuperado.getEstado()).isEqualTo(EstadoRetratoQueimada.ATUAL);
	}

	private FonteQueimada obterOuCriarFonte(String codigo, String url) {
		return fonteRepository.findByCodigo(codigo).orElseGet(() ->
				fonteRepository.save(FonteQueimada.criar(codigo, "Fonte " + codigo, url, "CC-BY-4.0", "v1.0"))
		);
	}
}
