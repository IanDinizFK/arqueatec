package br.com.arqueatec.backend.exception;

/** Exceção base para falhas de regra de negócio com código seguro para a API. */
public class BusinessException extends RuntimeException {

	private final String code;

	public BusinessException(String code, String message) {
		super(message);
		this.code = code;
	}

	public String getCode() {
		return code;
	}
}
