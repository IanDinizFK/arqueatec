package br.com.arqueatec.backend.integration.queimadas.inpe;

import br.com.arqueatec.backend.config.QueimadasProperties;
import br.com.arqueatec.backend.repository.queimadas.FocoQueimadaRepository;
import br.com.arqueatec.backend.service.queimadas.DeduplicadorFocoService;
import br.com.arqueatec.backend.service.queimadas.FocoNormalizado;
import br.com.arqueatec.backend.service.queimadas.NormalizadorFocoService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.math.BigDecimal;
import java.net.http.HttpClient;
import java.net.http.HttpConnectTimeoutException;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.nio.file.Path;
import java.time.Duration;
import java.time.LocalDate;
import java.time.Period;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class InpeIntegrationTest {

	@Mock
	private FocoQueimadaRepository focoRepository;

	@Mock
	private HttpClient httpClient;

	private InpeCsvParser parser;
	private InpeQueimadasClient client;
	private QueimadasProperties properties;

	@BeforeEach
	void setUp() {
		DeduplicadorFocoService deduplicador = new DeduplicadorFocoService(focoRepository);
		NormalizadorFocoService normalizador = new NormalizadorFocoService(deduplicador);
		parser = new InpeCsvParser(normalizador);

		properties = new QueimadasProperties(
				new QueimadasProperties.FonteProperties(
						"https://dataserver-coids.inpe.br/queimadas/queimadas/focos/csv/diario/Brasil/",
						List.of("dataserver-coids.inpe.br")),
				new QueimadasProperties.FonteProperties(
						"https://plataforma.monitorfogo.mapbiomas.org/api",
						List.of("plataforma.monitorfogo.mapbiomas.org")),
				new QueimadasProperties.SchedulerProperties("0 30 10 * * *", "America/Sao_Paulo"),
				new QueimadasProperties.HttpProperties(Duration.ofSeconds(10), Duration.ofSeconds(60), 3, Duration.ofSeconds(1)),
				new QueimadasProperties.RetentionProperties(Period.ofMonths(24), 1000),
				new QueimadasProperties.CacheProperties(Duration.ofHours(24), 10_000_000L),
				new QueimadasProperties.LimitsProperties(2000, org.springframework.util.unit.DataSize.ofMegabytes(1),
						org.springframework.util.unit.DataSize.ofKilobytes(256), 14),
				new QueimadasProperties.RateLimitProperties(120, Duration.ofMinutes(1), false)
		);

		client = new InpeQueimadasClient(properties, parser, httpClient);
	}

	@Test
	void deveFazerParseStreamingDeFixtureRealValidandoHashEValores() {
		String csvConteudo = """
				id,lat,lon,data_hora_gmt,satelite,municipio,estado,pais,municipio_id,estado_id,pais_id,numero_dias_sem_chuva,precipitacao,risco_fogo,bioma,frp
				333a5956-654a-38d5-915c-fbff8ef8c407,-7.115320,-34.861000,2026-08-01 14:30:00,NOAA-20,João Pessoa,Paraíba,Brasil,2507507,25,33,14,0.0,0.850000,Caatinga,12.5
				,-7.115400,-34.862000,2026-08-01 14:35:00,AQUA_M-T,João Pessoa,Paraíba,Brasil,2507507,25,33,-999,,0.920000,Caatinga,
				""";

		InputStream stream = new ByteArrayInputStream(csvConteudo.getBytes(StandardCharsets.UTF_8));
		InpeCsvParser.ResultadoParse resultado = parser.processar(stream);

		assertThat(resultado.totalLinhasProcessadas()).isEqualTo(2);
		assertThat(resultado.hashConteudoSha256()).hasSize(64);
		assertThat(resultado.focos()).hasSize(2);

		FocoNormalizado foco1 = resultado.focos().get(0);
		assertThat(foco1.idOrigem()).isEqualTo("333a5956-654a-38d5-915c-fbff8ef8c407");
		assertThat(foco1.latitude()).isEqualByComparingTo("-7.115320");
		assertThat(foco1.longitude()).isEqualByComparingTo("-34.861000");
		assertThat(foco1.diasSemChuva()).isEqualTo(14);
		assertThat(foco1.precipitacao()).isEqualByComparingTo("0.0");
		assertThat(foco1.frp()).isEqualByComparingTo("12.5");

		FocoNormalizado foco2 = resultado.focos().get(1);
		assertThat(foco2.idOrigem()).isNull();
		assertThat(foco2.diasSemChuva()).isNull(); // -999 interpretado como nulo
		assertThat(foco2.precipitacao()).isNull(); // vazio interpretado como nulo
		assertThat(foco2.frp()).isNull(); // vazio interpretado como nulo
		assertThat(foco2.riscoFogo()).isEqualByComparingTo("0.92");
	}

	@Test
	void deveRejeitarCsvComCabecalhoIncompativel() {
		String csvIncompleto = """
				lat,lon,satelite
				-7.1,-34.8,NOAA-20
				""";

		InputStream stream = new ByteArrayInputStream(csvIncompleto.getBytes(StandardCharsets.UTF_8));
		assertThatThrownBy(() -> parser.processar(stream))
				.isInstanceOf(InpeSchemaInvalidoException.class)
				.hasMessageContaining("Coluna obrigatória ausente");
	}

	@Test
	void deveClassificarArquivoTruncadoQuandoLeituraInterrompida() {
		InputStream streamTruncado = new InputStream() {
			private int contador = 0;
			private final byte[] dados = "id,lat,lon,data_hora_gmt,satelite,municipio_id,estado_id\n1,-7,".getBytes(StandardCharsets.UTF_8);

			@Override
			public int read() throws IOException {
				if (contador < dados.length) {
					return dados[contador++];
				}
				throw new IOException("Conexão interrompida");
			}
		};

		assertThatThrownBy(() -> parser.processar(streamTruncado))
				.isInstanceOf(InpeArquivoTruncadoException.class);
	}

	@Test
	@SuppressWarnings("unchecked")
	void deveClassificarTimeoutERespostasIndisponiveisDoInpe() throws Exception {
		LocalDate data = LocalDate.of(2026, 8, 1);

		// Timeout
		when(httpClient.send(any(HttpRequest.class), any(HttpResponse.BodyHandler.class)))
				.thenThrow(new HttpConnectTimeoutException("Connect timed out"));

		assertThatThrownBy(() -> client.baixarEProcessar(data))
				.isInstanceOf(InpeTimeoutException.class)
				.hasMessageContaining("Timeout durante comunicação");

		// 404 Indisponível
		HttpResponse<InputStream> response404 = mock(HttpResponse.class);
		when(response404.statusCode()).thenReturn(404);
		when(httpClient.send(any(HttpRequest.class), any(HttpResponse.BodyHandler.class)))
				.thenReturn(response404);

		assertThatThrownBy(() -> client.baixarEProcessar(data))
				.isInstanceOf(InpeIndisponivelException.class)
				.hasMessageContaining("HTTP 404");

		// 500 Erro Servidor
		HttpResponse<InputStream> response500 = mock(HttpResponse.class);
		when(response500.statusCode()).thenReturn(500);
		when(httpClient.send(any(HttpRequest.class), any(HttpResponse.BodyHandler.class)))
				.thenReturn(response500);

		assertThatThrownBy(() -> client.baixarEProcessar(data))
				.isInstanceOf(InpeIndisponivelException.class)
				.hasMessageContaining("HTTP 500");
	}

	@Test
	void deveImpedirConexoesNaoHttpsOuHostsNaoPermitidos() {
		assertThatThrownBy(() -> new QueimadasProperties.FonteProperties(
				"https://dataserver-coids.inpe.br/dir/", List.of("outro.host.com")))
				.isInstanceOf(IllegalArgumentException.class)
				.hasMessageContaining("allowlisted");

		assertThatThrownBy(() -> new QueimadasProperties.FonteProperties(
				"http://dataserver-coids.inpe.br/dir/", List.of("dataserver-coids.inpe.br")))
				.isInstanceOf(IllegalArgumentException.class)
				.hasMessageContaining("HTTPS");
	}

	@Test
	void deveMontarUrlsDiariaEMensalComSucesso() {
		LocalDate data = LocalDate.of(2026, 9, 11);
		java.time.YearMonth mes = java.time.YearMonth.of(2026, 8);

		String urlDiario = client.obterUrlDiario(data);
		assertThat(urlDiario).isEqualTo("https://dataserver-coids.inpe.br/queimadas/queimadas/focos/csv/diario/Brasil/focos_diario_br_20260911.csv");

		String urlMensal = client.obterUrlMensal(mes);
		assertThat(urlMensal).isEqualTo("https://dataserver-coids.inpe.br/queimadas/queimadas/focos/csv/mensal/Brasil/focos_mensal_br_202608.csv");
	}

	@Test
	@SuppressWarnings("unchecked")
	void deveBaixarEParticionarArquivoMensalSemReterMesEmMemoria(@TempDir Path tempDir)
			throws IOException, InterruptedException {
		String csvValido = """
				id,lat,lon,data_hora_gmt,satelite,municipio,estado,pais,municipio_id,estado_id,pais_id,numero_dias_sem_chuva,precipitacao,risco_fogo,bioma,frp
				4107e0d9-4582-35ac-b76b-39a4891552ae,-18.041400,-51.331700,2026-08-01 00:00:00,GOES-19,JATAÍ,GOIÁS,Brasil,5211909,52,33,7.0,0.0,1.0,Cerrado,82.4
				""";

		HttpResponse<InputStream> response = mock(HttpResponse.class);
		when(response.statusCode()).thenReturn(200);
		when(response.body()).thenReturn(new ByteArrayInputStream(csvValido.getBytes(StandardCharsets.UTF_8)));

		when(httpClient.send(any(HttpRequest.class), any(HttpResponse.BodyHandler.class)))
				.thenReturn(response);

		InpeCsvParser.ParticionamentoMensal resultado = client.baixarEParticionarMensal(
				java.time.YearMonth.of(2026, 8), tempDir);

		assertThat(resultado).isNotNull();
		assertThat(resultado.totalLinhasProcessadas()).isEqualTo(1);
		assertThat(resultado.arquivosPorDia()).containsKey(LocalDate.of(2026, 8, 1));

		InpeCsvParser.ResultadoParse dia = client.processarParticaoDiaria(
				resultado.arquivosPorDia().get(LocalDate.of(2026, 8, 1)));
		assertThat(dia.focos()).hasSize(1);
		assertThat(dia.focos().get(0).satelite()).isEqualTo("GOES-19");
		assertThat(dia.focos().get(0).municipioIbge()).isEqualTo("5211909");
	}

	@Test
	@SuppressWarnings("unchecked")
	void deveRejeitarRegistroForaDoMesSolicitado(@TempDir Path tempDir)
			throws IOException, InterruptedException {
		String csv = """
				id,lat,lon,data_hora_gmt,satelite,municipio,estado,pais,municipio_id,estado_id,pais_id,numero_dias_sem_chuva,precipitacao,risco_fogo,bioma,frp
				id-1,-18.0,-51.0,2026-07-31 23:00:00,GOES-19,JATAÍ,GOIÁS,Brasil,5211909,52,33,7,0,1,Cerrado,82.4
				""";
		HttpResponse<InputStream> response = mock(HttpResponse.class);
		when(response.statusCode()).thenReturn(200);
		when(response.body()).thenReturn(new ByteArrayInputStream(csv.getBytes(StandardCharsets.UTF_8)));
		when(httpClient.send(any(HttpRequest.class), any(HttpResponse.BodyHandler.class))).thenReturn(response);

		assertThatThrownBy(() -> client.baixarEParticionarMensal(java.time.YearMonth.of(2026, 8), tempDir))
				.isInstanceOf(InpeSchemaInvalidoException.class)
				.hasMessageContaining("fora do mês solicitado");
	}
}
