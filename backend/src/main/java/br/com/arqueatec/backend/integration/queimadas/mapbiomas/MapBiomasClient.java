package br.com.arqueatec.backend.integration.queimadas.mapbiomas;

import br.com.arqueatec.backend.config.QueimadasProperties;
import br.com.arqueatec.backend.domain.queimadas.TipoTerritorio;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.io.InputStream;
import java.math.BigDecimal;
import java.net.SocketTimeoutException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.net.http.HttpTimeoutException;
import java.time.Duration;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Objects;
import java.util.Optional;

/**
 * Cliente HTTP seguro para consulta à API oficial do MapBiomas Monitor do Fogo.
 * Executa apenas requisições HTTPS para hosts explicitamente autorizados, com
 * política de timeouts e tradução para exceções tipadas de contrato.
 */
@Component
public class MapBiomasClient {
	private static final Logger log = LoggerFactory.getLogger(MapBiomasClient.class);
	private static final Duration TIMEOUT_CONSULTA_RAPIDA = Duration.ofSeconds(5);
	private static final List<String> CODIGOS_ESTADOS_IBGE = List.of(
			"11", "12", "13", "14", "15", "16", "17",
			"21", "22", "23", "24", "25", "26", "27", "28", "29",
			"31", "32", "33", "35", "41", "42", "43",
			"50", "51", "52", "53");

	private final QueimadasProperties properties;
	private final HttpClient httpClient;
	private final ObjectMapper objectMapper;

	@org.springframework.beans.factory.annotation.Autowired
	public MapBiomasClient(QueimadasProperties properties, ObjectMapper objectMapper) {
		this(properties, objectMapper, HttpClient.newBuilder()
				.connectTimeout(properties.http().connectTimeout())
				.followRedirects(HttpClient.Redirect.NORMAL)
				.build());
	}

	public MapBiomasClient(QueimadasProperties properties, ObjectMapper objectMapper, HttpClient httpClient) {
		this.properties = Objects.requireNonNull(properties, "properties");
		this.objectMapper = Objects.requireNonNull(objectMapper, "objectMapper");
		this.httpClient = Objects.requireNonNull(httpClient, "httpClient");
	}

	/**
	 * Consulta os meses completos já publicados pelo MapBiomas para o ano informado.
	 */
	public List<Integer> consultarMesesDisponiveis(int ano) {
		String baseUrl = normalizarBaseUrl(properties.mapbiomas().baseUrl());
		String url = baseUrl + "/statistics/" + ano + "/months";
		URI uri = validarUrlSegura(url);

		HttpRequest request = HttpRequest.newBuilder()
				.uri(uri)
				.timeout(TIMEOUT_CONSULTA_RAPIDA)
				.header("User-Agent", "Arqueatec-Queimadas/1.0")
				.header("Accept", "application/json")
				.GET()
				.build();

		try {
			JsonNode raiz = executarRequisicaoJson(request, "consulta de meses disponíveis para o ano " + ano);
			List<Integer> meses = new ArrayList<>();
			JsonNode arrayMeses = raiz.isArray() ? raiz : raiz.get("meses");
			if (arrayMeses == null || !arrayMeses.isArray()) {
				throw new MapBiomasSchemaInvalidoException("Resposta do MapBiomas não contém array de meses");
			}
			for (JsonNode item : arrayMeses) {
				if (item.isNumber()) {
					meses.add(item.asInt());
				}
			}
			return meses;
		} catch (MapBiomasIntegrationException e) {
			throw e;
		} catch (Exception e) {
			throw new MapBiomasSchemaInvalidoException("Falha ao desserializar meses disponíveis do MapBiomas", e);
		}
	}

	/**
	 * Consulta as áreas mensais em hectares por território para a competência informada.
	 *
	 * @param competencia primeiro dia do mês correspondente à competência.
	 * @return lista de registros de área para Brasil, estados e municípios.
	 */
	public List<MapBiomasAreaRecord> consultarAreasMensais(LocalDate competencia) {
		Objects.requireNonNull(competencia, "competencia");
		if (competencia.getDayOfMonth() != 1) {
			throw new IllegalArgumentException("Competência mensal deve ser o primeiro dia do mês: " + competencia);
		}

		List<MapBiomasAreaRecord> registros = new ArrayList<>();
		consultarAreaMensal(TipoTerritorio.BRASIL, TipoTerritorio.CODIGO_BRASIL, competencia)
				.ifPresent(area -> registros.add(new MapBiomasAreaRecord(
						TipoTerritorio.BRASIL, TipoTerritorio.CODIGO_BRASIL, competencia, area)));
		for (String codigoEstado : CODIGOS_ESTADOS_IBGE) {
			consultarAreaMensal(TipoTerritorio.ESTADO, codigoEstado, competencia)
					.ifPresent(area -> registros.add(new MapBiomasAreaRecord(
							TipoTerritorio.ESTADO, codigoEstado, competencia, area)));
		}
		return registros;
	}

	/** Consulta a área mensal de um território no contrato público oficial do MapBiomas. */
	public Optional<BigDecimal> consultarAreaMensal(TipoTerritorio tipo, String territorioIbge,
			LocalDate competencia) {
		Objects.requireNonNull(competencia, "competencia");
		if (competencia.getDayOfMonth() != 1) {
			throw new IllegalArgumentException("Competência mensal deve ser o primeiro dia do mês: " + competencia);
		}
		return consultarAreaNoPeriodo(tipo, territorioIbge, competencia.getYear(),
				competencia.getMonthValue(), competencia.getMonthValue());
	}

	/** Consulta a soma publicada para um intervalo de meses do mesmo ano. */
	public Optional<BigDecimal> consultarAreaNoPeriodo(TipoTerritorio tipo, String territorioIbge,
			int ano, int mesInicial, int mesFinal) {
		Objects.requireNonNull(tipo, "tipo");
		String codigoNormalizado = tipo.validarENormalizarCodigo(territorioIbge);
		if (mesInicial < 1 || mesFinal > 12 || mesInicial > mesFinal) {
			throw new IllegalArgumentException("Intervalo mensal inválido: " + mesInicial + "-" + mesFinal);
		}

		String tipoApi = switch (tipo) {
			case BRASIL -> "country";
			case ESTADO -> "state";
			case MUNICIPIO -> "city";
		};
		String codigoApi = tipo == TipoTerritorio.BRASIL ? "0" : codigoNormalizado;
		String baseUrl = normalizarBaseUrl(properties.mapbiomas().baseUrl());
		String url = baseUrl + "/statistics/area/" + tipoApi + "/" + codigoApi + "/" + tipoApi
				+ "?year=" + ano + "&monthStart=" + mesInicial + "&monthEnd=" + mesFinal;
		HttpRequest request = novaRequisicao(validarUrlSegura(url));

		try {
			JsonNode raiz = executarRequisicaoJson(request,
					"consulta de área de " + codigoNormalizado + " em " + ano + "/" + mesInicial + "-" + mesFinal);
			JsonNode areaHa = raiz.get("areaHa");
			if (areaHa == null) {
				throw new MapBiomasSchemaInvalidoException("Resposta do MapBiomas não contém o campo areaHa");
			}
			if (areaHa.isNull()) {
				return Optional.empty();
			}
			if (!areaHa.isNumber()) {
				throw new MapBiomasSchemaInvalidoException("Campo areaHa do MapBiomas não é numérico");
			}
			return Optional.of(areaHa.decimalValue());
		} catch (MapBiomasIntegrationException e) {
			throw e;
		} catch (Exception e) {
			throw new MapBiomasSchemaInvalidoException("Falha ao desserializar área do MapBiomas", e);
		}
	}

	private HttpRequest novaRequisicao(URI uri) {
		return HttpRequest.newBuilder()
				.uri(uri)
				.timeout(TIMEOUT_CONSULTA_RAPIDA)
				.header("User-Agent", "Arqueatec-Queimadas/1.0")
				.header("Accept", "application/json")
				.GET()
				.build();
	}

	private JsonNode executarRequisicaoJson(HttpRequest request, String operacao) {
		int maxTentativas = Math.min(2, properties.http().maxAttempts());
		long backoffMillis = properties.http().retryBackoff().toMillis();

		for (int tentativa = 1; tentativa <= maxTentativas; tentativa++) {
			try {
				HttpResponse<InputStream> response = httpClient.send(request, HttpResponse.BodyHandlers.ofInputStream());
				int status = response.statusCode();

				if (status == 404) {
					throw new MapBiomasIndisponivelException("Recurso não encontrado no MapBiomas (HTTP 404): " + operacao);
				}
				if (status >= 500) {
					throw new MapBiomasIndisponivelException("Servidor do MapBiomas retornou falha (HTTP " + status + "): " + operacao);
				}
				if (status != 200) {
					throw new MapBiomasIndisponivelException("Resposta inesperada do MapBiomas (HTTP " + status + "): " + operacao);
				}

				try (InputStream body = response.body()) {
					return objectMapper.readTree(body);
				}

			} catch (MapBiomasIntegrationException e) {
				if (tentativa == maxTentativas) {
					throw e;
				}
				aplicarBackoff(backoffMillis);
			} catch (HttpTimeoutException | SocketTimeoutException e) {
				if (tentativa == maxTentativas) {
					throw new MapBiomasTimeoutException("Timeout na comunicação com MapBiomas para " + operacao, e);
				}
				aplicarBackoff(backoffMillis);
			} catch (IOException e) {
				if (tentativa == maxTentativas) {
					throw new MapBiomasIndisponivelException("Falha de I/O na comunicação com MapBiomas para " + operacao, e);
				}
				aplicarBackoff(backoffMillis);
			} catch (InterruptedException e) {
				Thread.currentThread().interrupt();
				throw new MapBiomasIndisponivelException("Comunicação com MapBiomas interrompida para " + operacao, e);
			}
		}

		throw new MapBiomasIndisponivelException("Tentativas de comunicação com MapBiomas esgotadas para " + operacao);
	}

	private String normalizarBaseUrl(String baseUrl) {
		if (baseUrl.endsWith("/")) {
			return baseUrl.substring(0, baseUrl.length() - 1);
		}
		return baseUrl;
	}

	private URI validarUrlSegura(String url) {
		URI uri = URI.create(url);
		if (!"https".equalsIgnoreCase(uri.getScheme())) {
			throw new SecurityException("Apenas conexões HTTPS são permitidas: " + url);
		}
		String host = uri.getHost() != null ? uri.getHost().toLowerCase(Locale.ROOT) : "";
		if (!properties.mapbiomas().allowedHosts().contains(host)) {
			throw new SecurityException("Host não permitido para acesso ao MapBiomas: " + host);
		}
		return uri;
	}

	private void aplicarBackoff(long millis) {
		if (millis <= 0) {
			return;
		}
		try {
			Thread.sleep(millis);
		} catch (InterruptedException e) {
			Thread.currentThread().interrupt();
		}
	}
}
