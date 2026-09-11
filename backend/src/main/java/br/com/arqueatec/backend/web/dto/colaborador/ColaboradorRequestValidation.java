package br.com.arqueatec.backend.web.dto.colaborador;

import java.net.URI;
import java.net.URISyntaxException;
import java.util.UUID;

/** Regras de validação compartilhadas pelos contratos administrativos de colaborador. */
public final class ColaboradorRequestValidation {

	/** Slugs são estáveis, minúsculos e seguros para a rota pública. */
	public static final String SLUG_PATTERN = "^[a-z0-9]+(?:-[a-z0-9]+)*$";

	/** URLs sociais são opcionais, mas quando informadas usam HTTPS e não credenciais. */
	public static final String SOCIAL_URL_PATTERN = "^(?:https://[^\\s]+)?$";
	/** Alias em português para manter o nome do campo do contrato explícito. */
	public static final String URL_SOCIAL_PATTERN = SOCIAL_URL_PATTERN;

	/** Posição da imagem aceita somente tokens de apresentação sem controle de CSS. */
	public static final String IMAGE_POSITION_PATTERN = "^[a-zA-Z0-9%+_.\\- ]{0,80}$";
	/** Alias em português para uso por requests e testes de contrato. */
	public static final String POSICAO_IMAGEM_PATTERN = IMAGE_POSITION_PATTERN;

	private ColaboradorRequestValidation() {
	}

	/**
	 * Confere a regra semântica da URL depois da validação sintática do campo.
	 *
	 * @param url URL candidata
	 * @return true quando a URL é omitida ou HTTPS sem credenciais
	 */
	public static boolean urlSocialPermitida(String url) {
		if (url == null || url.isBlank()) {
			return true;
		}
		String valor = url.trim();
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

	/** A associação de imagem e texto alternativo precisa ser consistente nos dois sentidos. */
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

	/** Impede controles e delimitadores de regra em um valor que será aplicado à apresentação. */
	public static boolean posicaoImagemPermitida(String posicao) {
		return posicao == null || posicao.matches(IMAGE_POSITION_PATTERN);
	}

	/** Garante que campos editoriais textuais não transportem caracteres de controle. */
	public static boolean textoSemControle(String... valores) {
		for (String valor : valores) {
			if (valor != null && contémControle(valor)) {
				return false;
			}
		}
		return true;
	}

	/** Publicação exige o gate de autorização e o conjunto mínimo de apresentação. */
	public static boolean publicacaoPermitida(boolean autorizada, UUID imagemPublicId, String imagemAlt,
			String nome, String funcao) {
		return autorizada
				&& imagemPublicId != null
				&& imagemAlt != null
				&& !imagemAlt.isBlank()
				&& nome != null
				&& !nome.isBlank()
				&& funcao != null
				&& !funcao.isBlank();
	}

	private static boolean contémControle(String valor) {
		return valor.chars().anyMatch(caractere -> Character.isISOControl(caractere));
	}
}
