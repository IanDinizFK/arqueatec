package br.com.arqueatec.backend.exception;

/** Indica que o slug informado já está associado a um colaborador ativo. */
public final class ColaboradorSlugConflictException extends ConflictException {

	public ColaboradorSlugConflictException() {
		super("COLABORADOR_SLUG_CONFLICT", "Já existe um colaborador ativo com este slug.");
	}
}
