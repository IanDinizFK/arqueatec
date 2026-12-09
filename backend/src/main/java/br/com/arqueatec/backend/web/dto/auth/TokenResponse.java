package br.com.arqueatec.backend.web.dto.auth;

import java.time.Instant;
import java.util.Objects;

/**
 * Access token emitido pela rotação. O novo refresh vai somente no cookie {@code HttpOnly};
 * o usuário é devolvido para a SPA restaurar a sessão após recarregar a página (spec 025).
 */
public record TokenResponse(
		String accessToken,
		Instant accessTokenExpiresAt,
		UsuarioAuthResponse usuario) {

	public TokenResponse {
		Objects.requireNonNull(accessToken, "accessToken");
		Objects.requireNonNull(accessTokenExpiresAt, "accessTokenExpiresAt");
		Objects.requireNonNull(usuario, "usuario");
	}
}
