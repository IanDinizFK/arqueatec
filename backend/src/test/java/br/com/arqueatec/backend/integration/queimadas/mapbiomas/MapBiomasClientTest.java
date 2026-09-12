package br.com.arqueatec.backend.integration.queimadas.mapbiomas;

import br.com.arqueatec.backend.config.QueimadasProperties;
import br.com.arqueatec.backend.domain.queimadas.TipoTerritorio;
import tools.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.ArgumentCaptor;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.util.unit.DataSize;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.math.BigDecimal;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.net.http.HttpTimeoutException;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.LocalDate;
import java.time.Period;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class MapBiomasClientTest {

	@Mock
	private HttpClient httpClient;

	private QueimadasProperties properties;
	private ObjectMapper objectMapper;
	private MapBiomasClient client;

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
		objectMapper = new ObjectMapper();
		client = new MapBiomasClient(properties, objectMapper, httpClient);
	}

	@Test
	void deveConsultarMesesDisponiveisComSucesso() throws IOException, InterruptedException {
		String json = "[1, 2, 3, 4, 5, 6, 7]";
		HttpResponse<InputStream> response = mock(HttpResponse.class);
		when(response.statusCode()).thenReturn(200);
		when(response.body()).thenReturn(new ByteArrayInputStream(json.getBytes(StandardCharsets.UTF_8)));

		when(httpClient.send(any(HttpRequest.class), any(HttpResponse.BodyHandler.class)))
				.thenReturn(response);

		List<Integer> meses = client.consultarMesesDisponiveis(2026);

		assertThat(meses).containsExactly(1, 2, 3, 4, 5, 6, 7);
		ArgumentCaptor<HttpRequest> requestCaptor = ArgumentCaptor.forClass(HttpRequest.class);
		verify(httpClient).send(requestCaptor.capture(), any(HttpResponse.BodyHandler.class));
		assertThat(requestCaptor.getValue().uri().toString())
				.isEqualTo("https://plataforma.monitorfogo.mapbiomas.org/api/statistics/2026/months");
	}

	@Test
	void deveConsultarAreaTerritorialNoContratoOficial() throws IOException, InterruptedException {
		String json = "{\"areaHa\": 1603.02}";

		HttpResponse<InputStream> response = mock(HttpResponse.class);
		when(response.statusCode()).thenReturn(200);
		when(response.body()).thenReturn(new ByteArrayInputStream(json.getBytes(StandardCharsets.UTF_8)));

		when(httpClient.send(any(HttpRequest.class), any(HttpResponse.BodyHandler.class)))
				.thenReturn(response);

		var area = client.consultarAreaNoPeriodo(TipoTerritorio.ESTADO, "25", 2026, 6, 7);

		assertThat(area).contains(new BigDecimal("1603.02"));
		ArgumentCaptor<HttpRequest> requestCaptor = ArgumentCaptor.forClass(HttpRequest.class);
		verify(httpClient).send(requestCaptor.capture(), any(HttpResponse.BodyHandler.class));
		assertThat(requestCaptor.getValue().uri().toString()).isEqualTo(
				"https://plataforma.monitorfogo.mapbiomas.org/api/statistics/area/state/25/state?year=2026&monthStart=6&monthEnd=7");
	}

	@Test
	void deveRetornarVazioQuandoCompetenciaAindaNaoFoiPublicada() throws IOException, InterruptedException {
		String json = "{\"areaHa\": null}";
		HttpResponse<InputStream> response = mock(HttpResponse.class);
		when(response.statusCode()).thenReturn(200);
		when(response.body()).thenReturn(new ByteArrayInputStream(json.getBytes(StandardCharsets.UTF_8)));
		when(httpClient.send(any(HttpRequest.class), any(HttpResponse.BodyHandler.class))).thenReturn(response);

		assertThat(client.consultarAreaMensal(TipoTerritorio.BRASIL, "BR", LocalDate.of(2026, 8, 1)))
				.isEmpty();
	}

	@Test
	void deveLancarMapBiomasTimeoutExceptionAposEsgotarTentativas() throws IOException, InterruptedException {
		when(httpClient.send(any(HttpRequest.class), any(HttpResponse.BodyHandler.class)))
				.thenThrow(new HttpTimeoutException("Timeout na leitura"));

		assertThatThrownBy(() -> client.consultarMesesDisponiveis(2026))
				.isInstanceOf(MapBiomasTimeoutException.class)
				.hasMessageContaining("Timeout na comunicação");
	}

	@Test
	void deveLancarMapBiomasIndisponivelExceptionEmErro500() throws IOException, InterruptedException {
		HttpResponse<InputStream> response = mock(HttpResponse.class);
		when(response.statusCode()).thenReturn(500);

		when(httpClient.send(any(HttpRequest.class), any(HttpResponse.BodyHandler.class)))
				.thenReturn(response);

		assertThatThrownBy(() -> client.consultarMesesDisponiveis(2026))
				.isInstanceOf(MapBiomasIndisponivelException.class)
				.hasMessageContaining("HTTP 500");
	}

	@Test
	void deveLancarMapBiomasSchemaInvalidoExceptionQuandoJsonForIncompativel() throws IOException, InterruptedException {
		String jsonInvalido = "{\"resultado\": \"invalido\"}";
		HttpResponse<InputStream> response = mock(HttpResponse.class);
		when(response.statusCode()).thenReturn(200);
		when(response.body()).thenReturn(new ByteArrayInputStream(jsonInvalido.getBytes(StandardCharsets.UTF_8)));

		when(httpClient.send(any(HttpRequest.class), any(HttpResponse.BodyHandler.class)))
				.thenReturn(response);

		assertThatThrownBy(() -> client.consultarMesesDisponiveis(2026))
				.isInstanceOf(MapBiomasSchemaInvalidoException.class);
	}
}
