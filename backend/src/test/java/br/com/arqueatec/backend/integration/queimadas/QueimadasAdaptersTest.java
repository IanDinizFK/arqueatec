package br.com.arqueatec.backend.integration.queimadas;

import br.com.arqueatec.backend.config.QueimadasProperties;
import br.com.arqueatec.backend.domain.queimadas.TipoTerritorio;
import br.com.arqueatec.backend.integration.queimadas.inpe.InpeArquivoTruncadoException;
import br.com.arqueatec.backend.integration.queimadas.inpe.InpeCsvParser;
import br.com.arqueatec.backend.integration.queimadas.inpe.InpeSchemaInvalidoException;
import br.com.arqueatec.backend.integration.queimadas.mapbiomas.MapBiomasClient;
import br.com.arqueatec.backend.integration.queimadas.mapbiomas.MapBiomasIndisponivelException;
import br.com.arqueatec.backend.integration.queimadas.mapbiomas.MapBiomasSchemaInvalidoException;
import br.com.arqueatec.backend.integration.queimadas.mapbiomas.MapBiomasTimeoutException;
import br.com.arqueatec.backend.repository.queimadas.FocoQueimadaRepository;
import br.com.arqueatec.backend.service.queimadas.DeduplicadorFocoService;
import br.com.arqueatec.backend.service.queimadas.FocoNormalizado;
import br.com.arqueatec.backend.service.queimadas.NormalizadorFocoService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.core.io.ClassPathResource;
import org.springframework.util.unit.DataSize;
import tools.jackson.databind.ObjectMapper;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.math.BigDecimal;
import java.net.http.HttpClient;
import java.net.http.HttpConnectTimeoutException;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.LocalDate;
import java.time.Period;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

/**
 * Testes de integração e adaptadores para INPE e MapBiomas utilizando fixtures (AC-001, AC-002, AC-004, AC-008).
 */
class QueimadasAdaptersTest {

	private NormalizadorFocoService normalizador;
	private InpeCsvParser inpeParser;
	private QueimadasProperties properties;
	private ObjectMapper objectMapper;

	@BeforeEach
	void setUp() {
		FocoQueimadaRepository focoRepo = mock(FocoQueimadaRepository.class);
		DeduplicadorFocoService dedup = new DeduplicadorFocoService(focoRepo);
		normalizador = new NormalizadorFocoService(dedup);
		inpeParser = new InpeCsvParser(normalizador);
		objectMapper = new ObjectMapper();
		properties = new QueimadasProperties(
				new QueimadasProperties.FonteProperties("https://queimadas.dgi.inpe.br/queimadas/dados-abertos",
						List.of("queimadas.dgi.inpe.br")),
				new QueimadasProperties.FonteProperties("https://plataforma.monitorfogo.mapbiomas.org/api/v1",
						List.of("plataforma.monitorfogo.mapbiomas.org")),
				new QueimadasProperties.SchedulerProperties("0 30 10 * * *", "America/Sao_Paulo"),
				new QueimadasProperties.HttpProperties(Duration.ofSeconds(5), Duration.ofSeconds(10), 3, Duration.ofMillis(100)),
				new QueimadasProperties.RetentionProperties(Period.ofMonths(24), 500),
				new QueimadasProperties.CacheProperties(Duration.ofHours(24), DataSize.ofMegabytes(64).toBytes()),
				new QueimadasProperties.LimitsProperties(2000, DataSize.ofKilobytes(500), DataSize.ofKilobytes(256), 14),
				new QueimadasProperties.RateLimitProperties(120, Duration.ofMinutes(1), false)
		);
	}

	@Test
	void deveProcessarFixtureInpeValidaComUuidEFallbackExato() throws IOException {
		ClassPathResource resource = new ClassPathResource("queimadas/inpe-valido.csv");
		try (InputStream is = resource.getInputStream()) {
			InpeCsvParser.ResultadoParse resultado = inpeParser.processar(is);

			assertThat(resultado.focos()).hasSize(3);
			assertThat(resultado.hashConteudoSha256()).isNotEmpty();

			FocoNormalizado foco1 = resultado.focos().get(0);
			assertThat(foco1.idOrigem()).isEqualTo("a1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d");
			assertThat(foco1.chaveDeduplicacao()).hasSize(64);
			assertThat(foco1.latitude()).isEqualByComparingTo(new BigDecimal("-7.1150"));
			assertThat(foco1.longitude()).isEqualByComparingTo(new BigDecimal("-34.8631"));
			assertThat(foco1.municipioIbge()).isEqualTo("2507507");
			assertThat(foco1.estadoIbge()).isEqualTo("25");
			assertThat(foco1.frp()).isEqualByComparingTo(new BigDecimal("15.4"));
			assertThat(foco1.riscoFogo()).isEqualByComparingTo(new BigDecimal("0.85"));

			// Foco 2: sem UUID, idOrigem é nulo e gera chave SHA-256 natural exata
			FocoNormalizado foco2 = resultado.focos().get(1);
			assertThat(foco2.idOrigem()).isNull();
			assertThat(foco2.chaveDeduplicacao()).hasSize(64);
			assertThat(foco2.municipioIbge()).isEqualTo("2504009");
			assertThat(foco2.frp()).isNull();

			// Foco 3: métricas opcionais ausentes
			FocoNormalizado foco3 = resultado.focos().get(2);
			assertThat(foco3.diasSemChuva()).isNull();
			assertThat(foco3.precipitacao()).isNull();
			assertThat(foco3.riscoFogo()).isNull();
			assertThat(foco3.frp()).isEqualByComparingTo(new BigDecimal("18.2"));
		}
	}

	@Test
	void deveRejeitarFixtureInpeComSchemaInvalido() throws IOException {
		ClassPathResource resource = new ClassPathResource("queimadas/inpe-schema-invalido.csv");
		try (InputStream is = resource.getInputStream()) {
			assertThatThrownBy(() -> inpeParser.processar(is))
					.isInstanceOf(InpeSchemaInvalidoException.class)
					.hasMessageContaining("Coluna obrigatória ausente");
		}
	}

	@Test
	void deveLancarExcecaoQuandoStreamInpeForTruncado() {
		InputStream truncatedStream = new InputStream() {
			private int count = 0;
			@Override
			public int read() throws IOException {
				count++;
				if (count > 20) {
					throw new IOException("Fluxo de rede truncado no meio da linha");
				}
				return 'a';
			}
		};

		assertThatThrownBy(() -> inpeParser.processar(truncatedStream))
				.isInstanceOf(InpeArquivoTruncadoException.class);
	}

	@Test
	@SuppressWarnings("unchecked")
	void deveProcessarFixtureMapBiomasValida() throws Exception {
		HttpClient httpClient = mock(HttpClient.class);
		HttpResponse<InputStream> response = mock(HttpResponse.class);

		ClassPathResource resource = new ClassPathResource("queimadas/mapbiomas-valido.json");
		byte[] bytes = resource.getInputStream().readAllBytes();

		when(response.statusCode()).thenReturn(200);
		when(response.body()).thenReturn(new ByteArrayInputStream(bytes));
		when(httpClient.send(any(HttpRequest.class), any(HttpResponse.BodyHandler.class))).thenReturn(response);

		MapBiomasClient client = new MapBiomasClient(properties, objectMapper, httpClient);
		var area = client.consultarAreaNoPeriodo(TipoTerritorio.ESTADO, "25", 2026, 8, 8);

		assertThat(area).contains(new BigDecimal("1603.02"));
	}

	@Test
	@SuppressWarnings("unchecked")
	void deveMapearErrosDeTimeoutEIndisponibilidadeMapBiomas() throws Exception {
		HttpClient httpClient = mock(HttpClient.class);
		when(httpClient.send(any(HttpRequest.class), any(HttpResponse.BodyHandler.class)))
				.thenThrow(new HttpConnectTimeoutException("Timeout de conexão"));

		MapBiomasClient client = new MapBiomasClient(properties, objectMapper, httpClient);
		LocalDate competencia = LocalDate.of(2026, 8, 1);

		assertThatThrownBy(() -> client.consultarAreasMensais(competencia))
				.isInstanceOf(MapBiomasTimeoutException.class)
				.hasMessageContaining("Timeout");
	}

	@Test
	@SuppressWarnings("unchecked")
	void deveMapearErro500DoMapBiomasParaIndisponivel() throws Exception {
		HttpClient httpClient = mock(HttpClient.class);
		HttpResponse<InputStream> response = mock(HttpResponse.class);
		when(response.statusCode()).thenReturn(503);
		when(response.body()).thenReturn(new ByteArrayInputStream("{\"error\":\"Gateway Timeout\"}".getBytes(StandardCharsets.UTF_8)));
		when(httpClient.send(any(HttpRequest.class), any(HttpResponse.BodyHandler.class))).thenReturn(response);

		MapBiomasClient client = new MapBiomasClient(properties, objectMapper, httpClient);
		LocalDate competencia = LocalDate.of(2026, 8, 1);

		assertThatThrownBy(() -> client.consultarAreasMensais(competencia))
				.isInstanceOf(MapBiomasIndisponivelException.class);
	}
}
