package br.com.arqueatec.backend.exception;

/** Indica que o payload serializado ultrapassou o limite contratual máximo (HTTP 413). */
public class QueimadasResponseLimitExceededException extends BusinessException {
	public QueimadasResponseLimitExceededException(String message) {
		super("RESPONSE_LIMIT_EXCEEDED", message);
	}
}
