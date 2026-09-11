package br.com.arqueatec.backend.integration.mail;

public final class MailDeliveryException extends RuntimeException {
	private final String safeCode;
	public MailDeliveryException(String safeCode, Throwable cause) { super("Falha no envio SMTP", cause); this.safeCode=safeCode; }
	public MailDeliveryException(String safeCode) { super("Envio SMTP desabilitado"); this.safeCode=safeCode; }
	public String getSafeCode(){return safeCode;}
}
