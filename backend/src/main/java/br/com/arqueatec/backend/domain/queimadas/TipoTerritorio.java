package br.com.arqueatec.backend.domain.queimadas;

import java.util.Objects;
import java.util.regex.Pattern;

/** Níveis territoriais suportados para agregações e recortes espaciais. */
public enum TipoTerritorio {
	BRASIL,
	ESTADO,
	MUNICIPIO;

	private static final Pattern CODIGO_ESTADO = Pattern.compile("^[0-9]{2}$");
	private static final Pattern CODIGO_MUNICIPIO = Pattern.compile("^[0-9]{7}$");
	public static final String CODIGO_BRASIL = "BR";

	/** Valida e normaliza o código territorial conforme a regra do domínio. */
	public String validarENormalizarCodigo(String codigo) {
		String normalizado = Objects.requireNonNull(codigo, "codigo").trim();
		switch (this) {
			case BRASIL -> {
				if (!CODIGO_BRASIL.equalsIgnoreCase(normalizado)) {
					throw new IllegalArgumentException("Código territorial de BRASIL deve ser 'BR'");
				}
				return CODIGO_BRASIL;
			}
			case ESTADO -> {
				if (!CODIGO_ESTADO.matcher(normalizado).matches()) {
					throw new IllegalArgumentException("Código territorial de ESTADO deve ter 2 dígitos IBGE: " + codigo);
				}
				return normalizado;
			}
			case MUNICIPIO -> {
				if (!CODIGO_MUNICIPIO.matcher(normalizado).matches()) {
					throw new IllegalArgumentException("Código territorial de MUNICIPIO deve ter 7 dígitos IBGE: " + codigo);
				}
				return normalizado;
			}
			default -> throw new IllegalStateException("Tipo de território desconhecido: " + this);
		}
	}
}
