package br.com.arqueatec.backend.exception;

/** Indica referência de imagem ausente, inativa ou sem texto alternativo válido. */
public final class NoticiaImagemInvalidaException extends BusinessException {

	public NoticiaImagemInvalidaException() {
		super("NOTICIA_IMAGE_INVALID", "A imagem referenciada não é válida para a notícia.");
	}
}
