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
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.nio.file.Path;
import java.nio.file.Files;
import java.util.Locale;
import java.util.Objects;
import java.util.function.Function;

/** Cliente HTTP seguro e streaming para download dos arquivos diários e mensais do INPE. */
@Component
public class InpeQueimadasClient {
	private static final Logger log = LoggerFactory.getLogger(InpeQueimadasClient.class);
	private static final DateTimeFormatter FORMATO_ARQUIVO = DateTimeFormatter.BASIC_ISO_DATE;
	private static final DateTimeFormatter FORMATO_ARQUIVO_MENSAL = DateTimeFormatter.ofPattern("uuuuMM");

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
	 * Monta a URL canônica HTTPS para o CSV diário correspondente à data informada.
	 */
	public String obterUrlDiario(LocalDate data) {
		Objects.requireNonNull(data, "data");
		String nomeArquivo = "focos_diario_br_" + data.format(FORMATO_ARQUIVO) + ".csv";
		String base = properties.inpe().baseUrl();
		if (!base.endsWith("/")) {
			base += "/";
		}
		if (base.contains("/mensal/Brasil/")) {
			base = base.replace("/mensal/Brasil/", "/diario/Brasil/");
		} else if (!base.contains("/diario/Brasil/")) {
			base += "diario/Brasil/";
		}
		return base + nomeArquivo;
	}

	/**
	 * Monta a URL canônica HTTPS para o CSV mensal consolidado correspondente ao mês informado.
	 */
	public String obterUrlMensal(YearMonth mes) {
		Objects.requireNonNull(mes, "mes");
		String nomeArquivo = "focos_mensal_br_" + mes.format(FORMATO_ARQUIVO_MENSAL) + ".csv";
		String base = properties.inpe().baseUrl();
		if (!base.endsWith("/")) {
			base += "/";
		}
		if (base.contains("/diario/Brasil/")) {
			base = base.replace("/diario/Brasil/", "/mensal/Brasil/");
		} else if (!base.contains("/mensal/Brasil/")) {
			base += "mensal/Brasil/";
		}
		return base + nomeArquivo;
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
		String urlCompleta = obterUrlDiario(data);
		return baixarDeUrlEProcessar(urlCompleta, nomeArquivo, "data=" + data, parser::processar);
	}

	/**
	 * Baixa e processa em streaming o CSV de focos mensais correspondente ao mês informado.
	 *
	 * @param mes competência mensal da coleta.
	 * @return resultado com focos normalizados, hash do conteúdo e contagem.
	 */
	public InpeCsvParser.ParticionamentoMensal baixarEParticionarMensal(YearMonth mes,
			Path diretorioTemporario) {
		Objects.requireNonNull(mes, "mes");
		Objects.requireNonNull(diretorioTemporario, "diretorioTemporario");
		String nomeArquivo = "focos_mensal_br_" + mes.format(FORMATO_ARQUIVO_MENSAL) + ".csv";
		String urlCompleta = obterUrlMensal(mes);
		return baixarDeUrlEProcessar(urlCompleta, nomeArquivo, "mes=" + mes,
				stream -> parser.particionarMensal(stream, mes, diretorioTemporario));
	}

	/** Processa uma partição diária local previamente validada e gerada pelo parser mensal. */
	public InpeCsvParser.ResultadoParse processarParticaoDiaria(Path arquivo) {
		Objects.requireNonNull(arquivo, "arquivo");
		try (InputStream input = Files.newInputStream(arquivo)) {
			return parser.processar(input);
		} catch (IOException e) {
			throw new InpeArquivoTruncadoException("Falha ao reler partição diária temporária", e);
		}
	}

	private <T> T baixarDeUrlEProcessar(String urlCompleta, String nomeArquivo, String contextoLog,
			Function<InputStream, T> processador) {
		URI uri = validarUrlSegura(urlCompleta);

		HttpRequest request = HttpRequest.newBuilder()
				.uri(uri)
				.timeout(properties.http().readTimeout())
				.header("User-Agent", "Arqueatec-Queimadas/1.0")
				.GET()
				.build();

		log.info("Iniciando download do CSV do INPE: contexto={}, arquivo={}", contextoLog, nomeArquivo);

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
				return processador.apply(bodyStream);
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
