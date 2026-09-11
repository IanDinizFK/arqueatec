package br.com.arqueatec.backend.web.dto.auth;

import java.time.Instant;
import java.util.Objects;

/** Resposta de login sem campos de senha/hash e com expirações explícitas. */
public record LoginResponse(
		String accessToken,
		String refreshToken,
		Instant accessTokenExpiresAt,
		Instant refreshTokenExpiresAt,
		UsuarioAuthResponse usuario) {

	public LoginResponse {
		Objects.requireNonNull(accessToken, "accessToken");
		Objects.requireNonNull(refreshToken, "refreshToken");
		Objects.requireNonNull(accessTokenExpiresAt, "accessTokenExpiresAt");
		Objects.requireNonNull(refreshTokenExpiresAt, "refreshTokenExpiresAt");
		Objects.requireNonNull(usuario, "usuario");
	}
}
