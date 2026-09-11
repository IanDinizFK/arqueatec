package br.com.arqueatec.backend.security;

/** Sinaliza que a janela de tentativas de autenticação foi excedida. */
public class LoginRateLimitExceededException extends RuntimeException {

	public LoginRateLimitExceededException() {
		super("Limite temporário de tentativas excedido");
	}
}
