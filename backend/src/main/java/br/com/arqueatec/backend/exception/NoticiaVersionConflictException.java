package br.com.arqueatec.backend.exception;

/** Indica que a versão esperada não corresponde à versão persistida. */
public final class NoticiaVersionConflictException extends ConflictException {

	public NoticiaVersionConflictException() {
		super("NOTICIA_VERSION_CONFLICT", "A notícia foi alterada por outra operação. Recarregue e tente novamente.");
	}
}
