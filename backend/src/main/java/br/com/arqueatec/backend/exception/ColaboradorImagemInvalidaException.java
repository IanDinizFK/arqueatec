package br.com.arqueatec.backend.exception;

/** Indica referência de imagem ausente, inativa ou sem texto alternativo válido. */
public final class ColaboradorImagemInvalidaException extends BusinessException {

	public ColaboradorImagemInvalidaException() {
		super("COLABORADOR_IMAGE_INVALID", "A imagem referenciada não é válida para o colaborador.");
	}
}
