package br.com.arqueatec.backend.security;

/** Falha genérica de credenciais, sem revelar existência do usuário. */
public class InvalidCredentialsException extends RuntimeException {

	public InvalidCredentialsException() {
		super("Credenciais inválidas");
	}
}
