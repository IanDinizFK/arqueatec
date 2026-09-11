package br.com.arqueatec.backend.web.dto.auth;

import java.time.Instant;
import java.util.Objects;

/** Par de tokens emitido pela autenticação ou pela rotação. */
public record TokenResponse(
		String accessToken,
		String refreshToken,
		Instant accessTokenExpiresAt,
		Instant refreshTokenExpiresAt) {

	public TokenResponse {
		Objects.requireNonNull(accessToken, "accessToken");
		Objects.requireNonNull(refreshToken, "refreshToken");
		Objects.requireNonNull(accessTokenExpiresAt, "accessTokenExpiresAt");
		Objects.requireNonNull(refreshTokenExpiresAt, "refreshTokenExpiresAt");
	}
}
