package br.com.arqueatec.backend.web.dto.noticia;

import java.net.URI;
import java.net.URISyntaxException;
import java.util.UUID;

/** Regras de validação compartilhadas pelos contratos administrativos de notícia. */
public final class NoticiaRequestValidation {

	/** Slugs são estáveis, minúsculos e seguros para a rota pública. */
	public static final String SLUG_PATTERN = "^[a-z0-9]+(?:-[a-z0-9]+)*$";

	/** Aceita caminho relativo interno ou URL HTTPS absoluta; outros esquemas ficam fora do contrato. */
	public static final String DESTINO_PATTERN = "^(?:/(?!/)[^\\s]*|https://[^\\s]+)?$";

	private NoticiaRequestValidation() {
	}

	/**
	 * Confere a regra semântica da URL depois da validação sintática do campo.
	 *
	 * @param destino caminho interno ou URL candidata
	 * @return true quando o destino é omitido, interno ou HTTPS válido
	 */
	public static boolean destinoPermitido(String destino) {
		if (destino == null || destino.isBlank()) {
			return true;
		}
		String valor = destino.trim();
		if (valor.startsWith("/") && !valor.startsWith("//")
				&& valor.indexOf('\\') < 0 && !contémControle(valor)) {
			return true;
		}
		try {
			URI uri = new URI(valor);
			return "https".equalsIgnoreCase(uri.getScheme())
					&& uri.getHost() != null
					&& uri.getUserInfo() == null
					&& !contémControle(valor);
		} catch (URISyntaxException exception) {
			return false;
		}
	}

	/**
	 * A associação de imagem e texto alternativo precisa ser consistente nos dois sentidos.
	 */
	public static boolean imagemAltPermitido(UUID imagemPublicId, String imagemAlt) {
		if (imagemPublicId == null) {
			return imagemAlt == null || imagemAlt.isBlank();
		}
		return imagemAlt != null && !imagemAlt.isBlank();
	}

	/** Mantém campos textuais vazios fora do contrato sem alterar conteúdo editorial válido. */
	public static String textoOuNulo(String valor) {
		if (valor == null) {
			return null;
		}
		String normalizado = valor.trim();
		return normalizado.isEmpty() ? null : normalizado;
	}

	private static boolean contémControle(String valor) {
		return valor.chars().anyMatch(caractere -> Character.isISOControl(caractere));
	}
}
