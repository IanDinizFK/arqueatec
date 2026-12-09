package br.com.arqueatec.backend.security;

import jakarta.validation.constraints.Pattern;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

import java.util.List;

/**
 * Atributos do cookie que transporta o refresh token (spec 025, AC-025-007).
 * {@code allowedOrigins} lista SOMENTE as origens do site deste ambiente que podem usar a sessão
 * (CORS com credenciais e defesa CSRF); é separada da allowlist CORS pública, que pode incluir
 * outros ambientes sem credenciais.
 * Padrões seguros: {@code Secure}, {@code SameSite=Strict} e caminho restrito a {@code /api/v1/auth}.
 */
@Validated
@ConfigurationProperties(prefix = "arqueatec.security.auth.refresh-cookie")
public record RefreshCookieProperties(
		@Pattern(regexp = "[A-Za-z0-9_\\-]{1,64}") String name,
		Boolean secure,
		@Pattern(regexp = "Strict|Lax") String sameSite,
		@Pattern(regexp = "/[A-Za-z0-9/_\\-]*") String path,
		List<@Pattern(regexp = "https?://[^*\\s/]+") String> allowedOrigins) {

	public static final String NOME_PADRAO = "arq_refresh";
	public static final String CAMINHO_PADRAO = "/api/v1/auth";

	public RefreshCookieProperties {
		name = name == null || name.isBlank() ? NOME_PADRAO : name;
		secure = secure == null ? Boolean.TRUE : secure;
		sameSite = sameSite == null || sameSite.isBlank() ? "Strict" : sameSite;
		path = path == null || path.isBlank() ? CAMINHO_PADRAO : path;
		// Fail-closed: sem origens configuradas, nenhuma origem pode usar o cookie de sessão.
		allowedOrigins = allowedOrigins == null ? List.of() : List.copyOf(allowedOrigins);
	}
}
