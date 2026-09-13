package br.com.arqueatec.backend.integration.queimadas.inpe;

import br.com.arqueatec.backend.service.queimadas.FocoBrutoInput;
import br.com.arqueatec.backend.service.queimadas.FocoNormalizado;
import br.com.arqueatec.backend.service.queimadas.NormalizadorFocoService;
import org.apache.commons.csv.CSVFormat;
import org.apache.commons.csv.CSVParser;
import org.apache.commons.csv.CSVPrinter;
import org.apache.commons.csv.CSVRecord;
import org.springframework.stereotype.Component;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.BufferedWriter;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.security.DigestInputStream;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.function.Consumer;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.ZoneOffset;

/** Parser streaming de arquivos CSV diários emitidos pelo Programa Queimadas do INPE. */
@Component
public class InpeCsvParser {
	private static final String FONTE_CODIGO = "INPE";
	private static final Set<String> COLUNAS_OBRIGATORIAS = Set.of(
			"lat", "lon", "data_hora_gmt", "satelite", "municipio_id", "estado_id"
	);

	private final NormalizadorFocoService normalizador;

	public InpeCsvParser(NormalizadorFocoService normalizador) {
		this.normalizador = Objects.requireNonNull(normalizador, "normalizador");
	}

	/** Resultado do processamento de streaming com contagem de registros e hash SHA-256. */
	public record ResultadoParse(
			List<FocoNormalizado> focos,
			String hashConteudoSha256,
			long totalLinhasProcessadas
	) {
	}

	/** Arquivos diários temporários produzidos sem reter o mês inteiro na memória. */
	public record ParticionamentoMensal(
			Map<LocalDate, Path> arquivosPorDia,
			String hashConteudoSha256,
			long totalLinhasProcessadas
	) {
		public ParticionamentoMensal {
			arquivosPorDia = Map.copyOf(arquivosPorDia);
		}
	}

	/**
	 * Processa o stream de CSV em streaming, validando cabeçalho, calculando o hash SHA-256
	 * simultaneamente e emitindo os focos normalizados.
	 */
	public ResultadoParse processar(InputStream inputStream) {
		List<FocoNormalizado> coletados = new ArrayList<>();
		String hash = processarStreaming(inputStream, coletados::add);
		return new ResultadoParse(coletados, hash, coletados.size());
	}

	/**
	 * Processa o stream em streaming com callback, permitindo processar lotes massivos
	 * sem acumular tudo em memória se necessário.
	 */
	public String processarStreaming(InputStream inputStream, Consumer<FocoNormalizado> consumidor) {
		Objects.requireNonNull(inputStream, "inputStream");
		Objects.requireNonNull(consumidor, "consumidor");

		MessageDigest digest;
		try {
			digest = MessageDigest.getInstance("SHA-256");
		} catch (NoSuchAlgorithmException e) {
			throw new IllegalStateException("Algoritmo SHA-256 não disponível", e);
		}

		DigestInputStream digestStream = new DigestInputStream(inputStream, digest);
		BufferedReader reader = new BufferedReader(new InputStreamReader(digestStream, StandardCharsets.UTF_8));

		CSVFormat formato = CSVFormat.DEFAULT.builder()
				.setHeader()
				.setSkipHeaderRecord(true)
				.setIgnoreHeaderCase(true)
				.setTrim(true)
				.setAllowMissingColumnNames(true)
				.build();

		try (CSVParser parser = formato.parse(reader)) {
			validarCabecalho(parser.getHeaderMap());

			for (CSVRecord record : parser) {
				FocoBrutoInput bruto = mapearLinha(record);
				FocoNormalizado normalizado;
				try {
					normalizado = normalizador.normalizar(bruto, FONTE_CODIGO);
				} catch (IllegalArgumentException e) {
					throw new InpeSchemaInvalidoException("Linha " + record.getRecordNumber()
							+ " com formato inválido no CSV do INPE: " + e.getMessage(), e);
				}
				consumidor.accept(normalizado);
			}

		} catch (InpeIntegrationException e) {
			throw e;
		} catch (IOException | java.io.UncheckedIOException e) {
			throw new InpeArquivoTruncadoException("Falha de leitura ou fluxo truncado durante parse do CSV do INPE", e);
		} catch (Exception e) {
			if (e.getCause() instanceof IOException) {
				throw new InpeArquivoTruncadoException("Falha de leitura ou fluxo truncado durante parse do CSV do INPE", e);
			}
			throw new InpeSchemaInvalidoException("Erro inesperado na estrutura do CSV do INPE: " + e.getMessage(), e);
		}

		return HexFormat.of().formatHex(digest.digest());
	}

	/**
	 * Valida e particiona um CSV mensal em arquivos diários temporários. O método
	 * mantém somente o registro corrente e até 31 writers abertos, limitando o uso
	 * de heap independentemente do tamanho do arquivo de origem.
	 */
	public ParticionamentoMensal particionarMensal(InputStream inputStream, YearMonth mes,
			Path diretorioTemporario) {
		Objects.requireNonNull(inputStream, "inputStream");
		Objects.requireNonNull(mes, "mes");
		Objects.requireNonNull(diretorioTemporario, "diretorioTemporario");

		MessageDigest digest = novoDigest();
		Map<LocalDate, CSVPrinter> printers = new HashMap<>();
		Map<LocalDate, Path> arquivos = new HashMap<>();
		long total = 0;

		try {
			Files.createDirectories(diretorioTemporario);
			DigestInputStream digestStream = new DigestInputStream(inputStream, digest);
			BufferedReader reader = new BufferedReader(new InputStreamReader(digestStream, StandardCharsets.UTF_8));
			CSVFormat formato = formatoLeitura();

			try (CSVParser parser = formato.parse(reader)) {
				validarCabecalho(parser.getHeaderMap());
				String[] cabecalho = parser.getHeaderNames().toArray(String[]::new);

				for (CSVRecord record : parser) {
					FocoNormalizado normalizado = normalizarRegistro(record);
					LocalDate data = LocalDate.ofInstant(normalizado.deteccaoGmt(), ZoneOffset.UTC);
					if (!YearMonth.from(data).equals(mes)) {
						throw new InpeSchemaInvalidoException("Linha " + record.getRecordNumber()
								+ " pertence a " + data + ", fora do mês solicitado " + mes);
					}

					CSVPrinter printer = printers.get(data);
					if (printer == null) {
						Path arquivo = diretorioTemporario.resolve("focos_" + data + ".csv");
						BufferedWriter writer = Files.newBufferedWriter(arquivo, StandardCharsets.UTF_8,
								StandardOpenOption.CREATE_NEW, StandardOpenOption.WRITE);
						CSVFormat formatoSaida = CSVFormat.DEFAULT.builder().setHeader(cabecalho).build();
						printer = new CSVPrinter(writer, formatoSaida);
						printers.put(data, printer);
						arquivos.put(data, arquivo);
					}

					List<String> valores = new ArrayList<>(record.size());
					for (int indice = 0; indice < record.size(); indice++) {
						valores.add(record.get(indice));
					}
					printer.printRecord(valores);
					total++;
				}
			}
			fecharPrinters(printers);
			return new ParticionamentoMensal(arquivos, HexFormat.of().formatHex(digest.digest()), total);
		} catch (InpeIntegrationException e) {
			fecharPrintersSilenciosamente(printers);
			throw e;
		} catch (IOException | java.io.UncheckedIOException e) {
			fecharPrintersSilenciosamente(printers);
			throw new InpeArquivoTruncadoException(
					"Falha ao particionar CSV mensal do INPE em arquivos diários", e);
		} catch (Exception e) {
			fecharPrintersSilenciosamente(printers);
			throw new InpeSchemaInvalidoException(
					"Erro inesperado na estrutura do CSV mensal do INPE: " + e.getMessage(), e);
		}
	}

	private FocoNormalizado normalizarRegistro(CSVRecord record) {
		try {
			return normalizador.normalizar(mapearLinha(record), FONTE_CODIGO);
		} catch (IllegalArgumentException e) {
			throw new InpeSchemaInvalidoException("Linha " + record.getRecordNumber()
					+ " com formato inválido no CSV do INPE: " + e.getMessage(), e);
		}
	}

	private static MessageDigest novoDigest() {
		try {
			return MessageDigest.getInstance("SHA-256");
		} catch (NoSuchAlgorithmException e) {
			throw new IllegalStateException("Algoritmo SHA-256 não disponível", e);
		}
	}

	private static CSVFormat formatoLeitura() {
		return CSVFormat.DEFAULT.builder()
				.setHeader()
				.setSkipHeaderRecord(true)
				.setIgnoreHeaderCase(true)
				.setTrim(true)
				.setAllowMissingColumnNames(true)
				.build();
	}

	private static void fecharPrinters(Map<LocalDate, CSVPrinter> printers) throws IOException {
		for (CSVPrinter printer : printers.values()) {
			printer.close();
		}
	}

	private static void fecharPrintersSilenciosamente(Map<LocalDate, CSVPrinter> printers) {
		for (CSVPrinter printer : printers.values()) {
			try {
				printer.close();
			} catch (IOException ignored) {
				// A exceção original do download/parse tem precedência.
			}
		}
	}

	private void validarCabecalho(Map<String, Integer> headerMap) {
		if (headerMap == null || headerMap.isEmpty()) {
			throw new InpeSchemaInvalidoException("Arquivo CSV do INPE está vazio ou sem linha de cabeçalho");
		}

		Set<String> colunasPresentes = headerMap.keySet().stream()
				.filter(Objects::nonNull)
				.map(String::toLowerCase)
				.collect(java.util.stream.Collectors.toSet());

		for (String coluna : COLUNAS_OBRIGATORIAS) {
			if (!colunasPresentes.contains(coluna)) {
				// Aceita alternativas comuns se houver
				if ("lat".equals(coluna) && colunasPresentes.contains("latitude")) continue;
				if ("lon".equals(coluna) && colunasPresentes.contains("longitude")) continue;
				if ("data_hora_gmt".equals(coluna) && colunasPresentes.contains("data_pas")) continue;

				throw new InpeSchemaInvalidoException("Coluna obrigatória ausente no CSV do INPE: " + coluna);
			}
		}
	}

	private FocoBrutoInput mapearLinha(CSVRecord record) {
		String id = obterColunaOpcional(record, "id");
		String lat = obterColunaObrigatoria(record, "lat", "latitude");
		String lon = obterColunaObrigatoria(record, "lon", "longitude");
		String dataGmt = obterColunaObrigatoria(record, "data_hora_gmt", "data_pas");
		String satelite = obterColunaObrigatoria(record, "satelite");
		String municipioId = obterColunaObrigatoria(record, "municipio_id");
		String estadoId = obterColunaObrigatoria(record, "estado_id");

		String municipioNome = obterColunaOpcional(record, "municipio");
		if (municipioNome == null || municipioNome.isBlank()) {
			municipioNome = "Município " + municipioId;
		}
		String estadoNome = obterColunaOpcional(record, "estado");
		if (estadoNome == null || estadoNome.isBlank()) {
			estadoNome = "UF " + estadoId;
		}
		String bioma = obterColunaOpcional(record, "bioma");

		String diasSemChuva = obterColunaOpcional(record, "numero_dias_sem_chuva", "dias_sem_chuva");
		String precipitacao = obterColunaOpcional(record, "precipitacao");
		String riscoFogo = obterColunaOpcional(record, "risco_fogo");
		String frp = obterColunaOpcional(record, "frp");

		return new FocoBrutoInput(id, satelite, dataGmt, estadoId, municipioId,
				estadoNome, municipioNome, bioma, lat, lon, diasSemChuva, precipitacao, riscoFogo, frp);
	}

	private static String obterColunaObrigatoria(CSVRecord record, String... nomes) {
		for (String nome : nomes) {
			if (record.isMapped(nome)) {
				String val = record.get(nome);
				if (val != null && !val.trim().isEmpty()) {
					return val.trim();
				}
			}
		}
		throw new IllegalArgumentException("Coluna obrigatória sem valor: " + String.join("/", nomes));
	}

	private static String obterColunaOpcional(CSVRecord record, String... nomes) {
		for (String nome : nomes) {
			if (record.isMapped(nome)) {
				String val = record.get(nome);
				if (val != null) {
					String ajustado = val.trim();
					if (!ajustado.isEmpty()) {
						return ajustado;
					}
				}
			}
		}
		return null;
	}
}
