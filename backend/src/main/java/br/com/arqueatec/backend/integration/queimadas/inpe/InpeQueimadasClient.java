package br.com.arqueatec.backend.integration.queimadas.inpe;

import br.com.arqueatec.backend.config.QueimadasProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.io.InputStream;
import java.net.SocketTimeoutException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpConnectTimeoutException;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.net.http.HttpTimeoutException;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.Locale;
import java.util.Objects;

/** Cliente HTTP seguro e streaming para download dos arquivos diários do INPE. */
@Component
public class InpeQueimadasClient {
	private static final Logger log = LoggerFactory.getLogger(InpeQueimadasClient.class);
	private static final DateTimeFormatter FORMATO_ARQUIVO = DateTimeFormatter.BASIC_ISO_DATE;

	private final QueimadasProperties properties;
	private final InpeCsvParser parser;
	private final HttpClient httpClient;

	@org.springframework.beans.factory.annotation.Autowired
	public InpeQueimadasClient(QueimadasProperties properties, InpeCsvParser parser) {
		this(properties, parser, HttpClient.newBuilder()
				.connectTimeout(properties.http().connectTimeout())
				.followRedirects(HttpClient.Redirect.NORMAL)
				.build());
	}

	// Construtor para testes com HttpClient injetado/mockado
	public InpeQueimadasClient(QueimadasProperties properties, InpeCsvParser parser, HttpClient httpClient) {
		this.properties = Objects.requireNonNull(properties, "properties");
		this.parser = Objects.requireNonNull(parser, "parser");
		this.httpClient = Objects.requireNonNull(httpClient, "httpClient");
	}

	/**
	 * Baixa e processa em streaming o CSV de focos diários correspondente à data informada.
	 *
	 * @param data data de competência da coleta.
	 * @return resultado com focos normalizados, hash do conteúdo e contagem.
	 */
	public InpeCsvParser.ResultadoParse baixarEProcessar(LocalDate data) {
		Objects.requireNonNull(data, "data");
		String nomeArquivo = "focos_diario_br_" + data.format(FORMATO_ARQUIVO) + ".csv";
		String urlCompleta = properties.inpe().baseUrl();
		if (!urlCompleta.endsWith("/")) {
			urlCompleta += "/";
		}
		urlCompleta += nomeArquivo;

		URI uri = validarUrlSegura(urlCompleta);

		HttpRequest request = HttpRequest.newBuilder()
				.uri(uri)
				.timeout(properties.http().readTimeout())
				.header("User-Agent", "Arqueatec-Queimadas/1.0")
				.GET()
				.build();

		log.info("Iniciando download do CSV do INPE: data={}, arquivo={}", data, nomeArquivo);

		try {
			HttpResponse<InputStream> response = httpClient.send(request,
					HttpResponse.BodyHandlers.ofInputStream());

			int status = response.statusCode();
			if (status == 404) {
				throw new InpeIndisponivelException("Arquivo não encontrado no INPE (HTTP 404): " + nomeArquivo);
			}
			if (status >= 500) {
				throw new InpeIndisponivelException("Servidor do INPE retornou falha (HTTP " + status + "): " + nomeArquivo);
			}
			if (status != 200) {
				throw new InpeIndisponivelException("Resposta inesperada do INPE (HTTP " + status + "): " + nomeArquivo);
			}

			try (InputStream bodyStream = response.body()) {
				return parser.processar(bodyStream);
			}

		} catch (InpeIntegrationException e) {
			throw e;
		} catch (HttpTimeoutException | SocketTimeoutException e) {
			throw new InpeTimeoutException("Timeout durante comunicação com INPE para " + nomeArquivo, e);
		} catch (IOException e) {
			throw new InpeArquivoTruncadoException("Falha de I/O ou conexão interrompida durante download do INPE", e);
		} catch (InterruptedException e) {
			Thread.currentThread().interrupt();
			throw new InpeIndisponivelException("Download interrompido", e);
		}
	}

	private URI validarUrlSegura(String url) {
		URI uri = URI.create(url);
		if (!"https".equalsIgnoreCase(uri.getScheme())) {
			throw new SecurityException("Apenas conexões HTTPS são permitidas: " + url);
		}
		String host = uri.getHost() != null ? uri.getHost().toLowerCase(Locale.ROOT) : "";
		if (!properties.inpe().allowedHosts().contains(host)) {
			throw new SecurityException("Host não permitido para download do INPE: " + host);
		}
		return uri;
	}
}
