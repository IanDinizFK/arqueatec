package br.com.arqueatec.backend.exception;

/** Indica que a referência de imagem não pode ser usada no estado atual do recurso. */
public final class NoticiaImagemConflitoException extends ConflictException {

	public NoticiaImagemConflitoException() {
		super("NOTICIA_IMAGE_CONFLICT", "A imagem não pode ser associada à notícia no estado atual.");
	}
}
