package br.com.arqueatec.backend.exception;

/** Indica que o consumidor excedeu o rate limit de requisições por minuto (HTTP 429). */
public class QueimadasRateLimitException extends BusinessException {
	private final long retryAfterSeconds;

	public QueimadasRateLimitException(String message, long retryAfterSeconds) {
		super("RATE_LIMIT_EXCEEDED", message);
		this.retryAfterSeconds = retryAfterSeconds;
	}

	public long getRetryAfterSeconds() {
		return retryAfterSeconds;
	}
}
