package br.com.arqueatec.backend.security;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

import java.time.Duration;

/** Parâmetros de autenticação sem armazenar credenciais no repositório. */
@Validated
@ConfigurationProperties(prefix = "arqueatec.security.auth")
public record AuthProperties(
		@Min(4) @Max(31) int bcryptStrength,
		boolean bootstrapEnabled,
		@Email String bootstrapAdminEmail,
		String bootstrapAdminPasswordHash,
		@Min(1) int maxLoginAttempts,
		@NotNull Duration loginRateLimitWindow) {

	public AuthProperties {
		if (bcryptStrength == 0) {
			bcryptStrength = 12;
		}
		if (maxLoginAttempts == 0) {
			maxLoginAttempts = 5;
		}
		if (loginRateLimitWindow == null) {
			loginRateLimitWindow = Duration.ofMinutes(15);
		}
		if (loginRateLimitWindow.isZero() || loginRateLimitWindow.isNegative()) {
			throw new IllegalArgumentException("loginRateLimitWindow deve ser positiva");
		}
		if (bootstrapEnabled && (bootstrapAdminEmail == null || bootstrapAdminEmail.isBlank()
				|| bootstrapAdminPasswordHash == null || bootstrapAdminPasswordHash.isBlank())) {
			throw new IllegalArgumentException("bootstrap exige e-mail e hash BCrypt externos");
		}
		bootstrapAdminEmail = normalizeOptional(bootstrapAdminEmail);
		bootstrapAdminPasswordHash = normalizeOptional(bootstrapAdminPasswordHash);
	}

	private static String normalizeOptional(String value) {
		return value == null || value.isBlank() ? null : value.trim();
	}
}
