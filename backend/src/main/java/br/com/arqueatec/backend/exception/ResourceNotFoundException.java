package br.com.arqueatec.backend.exception;

/** Indica que o recurso solicitado não existe ou não é visível para o consumidor. */
public class ResourceNotFoundException extends BusinessException {

	public ResourceNotFoundException(String message) {
		super("RESOURCE_NOT_FOUND", message);
	}

	public ResourceNotFoundException(String resourceName, Object resourceId) {
		this("Recurso " + resourceName + " não encontrado.");
	}

	protected ResourceNotFoundException(String code, String message, boolean customCode) {
		super(code, message);
	}
}
