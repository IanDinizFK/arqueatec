package br.com.arqueatec.backend.exception;

/** Indica que o slug informado já está associado a uma notícia ativa. */
public final class NoticiaSlugConflictException extends ConflictException {

	public NoticiaSlugConflictException() {
		super("NOTICIA_SLUG_CONFLICT", "Já existe uma notícia ativa com este slug.");
	}
}
