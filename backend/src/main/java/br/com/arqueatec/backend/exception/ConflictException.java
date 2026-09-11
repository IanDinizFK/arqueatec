package br.com.arqueatec.backend.exception;

/** Indica conflito entre a operação solicitada e o estado atual do recurso. */
public class ConflictException extends BusinessException {

	public ConflictException(String message) {
		this("CONFLICT", message);
	}

	protected ConflictException(String code, String message) {
		super(code, message);
	}
}
