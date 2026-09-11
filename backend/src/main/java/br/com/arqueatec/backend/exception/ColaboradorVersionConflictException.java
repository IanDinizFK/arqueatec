package br.com.arqueatec.backend.exception;

/** Indica que a versão esperada não corresponde à versão persistida. */
public final class ColaboradorVersionConflictException extends ConflictException {

	public ColaboradorVersionConflictException() {
		super("COLABORADOR_VERSION_CONFLICT",
				"O colaborador foi alterado por outra operação. Recarregue e tente novamente.");
	}
}
