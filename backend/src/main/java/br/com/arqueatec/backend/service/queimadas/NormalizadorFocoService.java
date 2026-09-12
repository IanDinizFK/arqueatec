package br.com.arqueatec.backend.service.queimadas;

import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.Objects;
import java.util.regex.Pattern;

/** Normaliza registros brutos de focos aplicando regras de validação estritas e preservando coordenadas exatas. */
@Service
public class NormalizadorFocoService {
	private static final Pattern CODIGO_ESTADO = Pattern.compile("^[0-9]{2}$");
	private static final Pattern CODIGO_MUNICIPIO = Pattern.compile("^[0-9]{7}$");
	private static final BigDecimal LAT_MIN = new BigDecimal("-90");
	private static final BigDecimal LAT_MAX = new BigDecimal("90");
	private static final BigDecimal LON_MIN = new BigDecimal("-180");
	private static final BigDecimal LON_MAX = new BigDecimal("180");

	private static final DateTimeFormatter[] FORMATADORES_DATA = {
			DateTimeFormatter.ISO_INSTANT,
			DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss").withZone(ZoneOffset.UTC),
			DateTimeFormatter.ofPattern("yyyy/MM/dd HH:mm:ss").withZone(ZoneOffset.UTC),
			DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm:ss").withZone(ZoneOffset.UTC)
	};

	private final DeduplicadorFocoService deduplicador;

	public NormalizadorFocoService(DeduplicadorFocoService deduplicador) {
		this.deduplicador = Objects.requireNonNull(deduplicador, "deduplicador");
	}

	/**
	 * Normaliza um registro bruto de foco para uma representação tipada e calcula a
	 * chave de deduplicação canônica.
	 *
	 * @throws IllegalArgumentException se alguma coluna obrigatória ou formato for inválido.
	 */
	public FocoNormalizado normalizar(FocoBrutoInput bruto, String codigoFonte) {
		Objects.requireNonNull(bruto, "bruto");
		Objects.requireNonNull(codigoFonte, "codigoFonte");

		String idOrigem = limparTextoOpcional(bruto.idOrigem(), 80);
		String satelite = validarTextoObrigatorio(bruto.satelite(), 40, "satelite");
		Instant deteccaoGmt = interpretarInstanteGmt(bruto.dataHoraGmt());
		String estadoIbge = validarCodigoEstado(bruto.estadoIbge());
		String municipioIbge = validarCodigoMunicipio(bruto.municipioIbge());
		String estadoNome = validarTextoObrigatorio(bruto.estadoNome(), 80, "estado");
		String municipioNome = validarTextoObrigatorio(bruto.municipioNome(), 160, "municipio");
		String bioma = limparTextoOpcional(bruto.bioma(), 60);

		BigDecimal latitude = validarCoordenada(bruto.latitude(), LAT_MIN, LAT_MAX, "latitude");
		BigDecimal longitude = validarCoordenada(bruto.longitude(), LON_MIN, LON_MAX, "longitude");

		// Métricas ambientais: vazio/nulo é dado ausente válido, valor negativo é rejeitado
		Integer diasSemChuva = interpretarDiasSemChuva(bruto.diasSemChuva());
		BigDecimal precipitacao = interpretarMetricaOpcional(bruto.precipitacao(), "precipitacao");
		BigDecimal riscoFogo = interpretarMetricaOpcional(bruto.riscoFogo(), "riscoFogo");
		BigDecimal frp = interpretarMetricaOpcional(bruto.frp(), "frp");

		String chaveDeduplicacao = deduplicador.calcularChaveDeduplicacao(
				codigoFonte, idOrigem, municipioIbge, latitude, longitude, deteccaoGmt);

		return new FocoNormalizado(idOrigem, chaveDeduplicacao, deteccaoGmt, satelite,
				estadoIbge, municipioIbge, estadoNome, municipioNome, bioma,
				latitude, longitude, diasSemChuva, precipitacao, riscoFogo, frp);
	}

	private static Instant interpretarInstanteGmt(String texto) {
		if (texto == null || texto.trim().isEmpty()) {
			throw new IllegalArgumentException("Data/hora GMT é obrigatória");
		}
		String ajustado = texto.trim();

		for (DateTimeFormatter formatador : FORMATADORES_DATA) {
			try {
				return formatador.parse(ajustado, Instant::from);
			} catch (DateTimeParseException ignored) {
				// Tenta o próximo formato suportado
			}
		}

		// Fallback para formato local sem fuso explícito assumido como UTC
		try {
			LocalDateTime ldt = LocalDateTime.parse(ajustado.replace('/', '-').replace(' ', 'T'));
			return ldt.toInstant(ZoneOffset.UTC);
		} catch (Exception e) {
			throw new IllegalArgumentException("Formato inválido de data/hora GMT: " + texto, e);
		}
	}

	private static BigDecimal validarCoordenada(String texto, BigDecimal min, BigDecimal max, String nome) {
		if (texto == null || texto.trim().isEmpty()) {
			throw new IllegalArgumentException("Coordenada " + nome + " é obrigatória");
		}
		try {
			BigDecimal valor = new BigDecimal(texto.trim().replace(',', '.'));
			if (valor.compareTo(min) < 0 || valor.compareTo(max) > 0) {
				throw new IllegalArgumentException(nome + " fora dos limites [" + min + ", " + max + "]: " + valor);
			}
			return valor;
		} catch (NumberFormatException e) {
			throw new IllegalArgumentException("Coordenada " + nome + " numérica inválida: " + texto, e);
		}
	}

	private static String validarCodigoEstado(String codigo) {
		if (codigo == null || !CODIGO_ESTADO.matcher(codigo.trim()).matches()) {
			throw new IllegalArgumentException("Código IBGE do estado deve ter 2 dígitos: " + codigo);
		}
		return codigo.trim();
	}

	private static String validarCodigoMunicipio(String codigo) {
		if (codigo == null || !CODIGO_MUNICIPIO.matcher(codigo.trim()).matches()) {
			throw new IllegalArgumentException("Código IBGE do município deve ter 7 dígitos: " + codigo);
		}
		return codigo.trim();
	}

	private static String validarTextoObrigatorio(String valor, int maximo, String campo) {
		if (valor == null || valor.trim().isEmpty()) {
			throw new IllegalArgumentException("Campo obrigatório: " + campo);
		}
		String ajustado = valor.trim();
		if (ajustado.length() > maximo) {
			throw new IllegalArgumentException(campo + " excede o tamanho máximo de " + maximo + " caracteres");
		}
		return ajustado;
	}

	private static String limparTextoOpcional(String valor, int maximo) {
		if (valor == null) {
			return null;
		}
		String ajustado = valor.trim();
		if (ajustado.isEmpty()) {
			return null;
		}
		if (ajustado.length() > maximo) {
			throw new IllegalArgumentException("Texto excede o tamanho máximo de " + maximo + " caracteres");
		}
		return ajustado;
	}

	private static boolean isSentinelaInpe(double val) {
		return val <= -99.0;
	}

	private static Integer interpretarDiasSemChuva(String texto) {
		if (texto == null || texto.trim().isEmpty() || texto.trim().equalsIgnoreCase("null")) {
			return null;
		}
		try {
			double val = Double.parseDouble(texto.trim().replace(',', '.'));
			if (isSentinelaInpe(val)) {
				// Valores sentinelas do INPE (como -999 ou -999.0) indicam ausência de medição
				return null;
			}
			if (val < 0) {
				throw new IllegalArgumentException("Dias sem chuva não pode ser negativo: " + texto);
			}
			return (int) Math.round(val);
		} catch (NumberFormatException e) {
			throw new IllegalArgumentException("Valor numérico inválido para dias sem chuva: " + texto, e);
		}
	}

	private static BigDecimal interpretarMetricaOpcional(String texto, String nome) {
		if (texto == null || texto.trim().isEmpty() || texto.trim().equalsIgnoreCase("null")) {
			return null;
		}
		try {
			BigDecimal valor = new BigDecimal(texto.trim().replace(',', '.'));
			if (isSentinelaInpe(valor.doubleValue())) {
				// Valores sentinelas do INPE (como -999.0 ou -999) indicam ausência de medição
				return null;
			}
			if (valor.compareTo(BigDecimal.ZERO) < 0) {
				throw new IllegalArgumentException(nome + " não pode ser negativo: " + texto);
			}
			return valor;
		} catch (NumberFormatException e) {
			throw new IllegalArgumentException("Valor numérico inválido para " + nome + ": " + texto, e);
		}
	}
}
