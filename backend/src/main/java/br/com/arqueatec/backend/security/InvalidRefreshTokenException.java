package br.com.arqueatec.backend.security;

/** Falha genérica para refresh ausente, inválido, expirado, consumido ou revogado. */
public class InvalidRefreshTokenException extends RuntimeException {

	public InvalidRefreshTokenException() {
		super("Refresh token inválido");
	}
}
