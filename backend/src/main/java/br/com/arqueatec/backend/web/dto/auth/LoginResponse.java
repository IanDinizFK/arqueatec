package br.com.arqueatec.backend.web.dto.auth;

import java.time.Instant;
import java.util.Objects;

/**
 * Resposta de login sem senha/hash. O refresh token não trafega no corpo: vai somente
 * no cookie {@code HttpOnly} (spec 025, AC-025-006/007).
 */
public record LoginResponse(
		String accessToken,
		Instant accessTokenExpiresAt,
		UsuarioAuthResponse usuario) {

	public LoginResponse {
		Objects.requireNonNull(accessToken, "accessToken");
		Objects.requireNonNull(accessTokenExpiresAt, "accessTokenExpiresAt");
		Objects.requireNonNull(usuario, "usuario");
	}
}
