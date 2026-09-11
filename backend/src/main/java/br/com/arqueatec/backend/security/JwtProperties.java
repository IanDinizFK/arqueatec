package br.com.arqueatec.backend.security;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

import java.time.Duration;
import java.util.Objects;

/** Configuração externa das chaves e do contrato temporal dos JWTs. */
@Validated
@ConfigurationProperties(prefix = "arqueatec.security.jwt")
public record JwtProperties(
		@NotBlank String issuer,
		@NotBlank String audience,
		@NotBlank String keyId,
		@NotBlank String privateKey,
		@NotBlank String publicKey,
		String previousPublicKey,
		@NotNull Duration accessTokenTtl,
		@NotNull Duration refreshTokenTtl) {

	public JwtProperties {
		issuer = normalizeRequired(issuer, "issuer");
		audience = normalizeRequired(audience, "audience");
		keyId = normalizeRequired(keyId, "keyId");
		privateKey = normalizeRequired(privateKey, "privateKey");
		publicKey = normalizeRequired(publicKey, "publicKey");
		accessTokenTtl = Objects.requireNonNull(accessTokenTtl, "accessTokenTtl");
		refreshTokenTtl = Objects.requireNonNull(refreshTokenTtl, "refreshTokenTtl");
		if (!Duration.ofMinutes(15).equals(accessTokenTtl)) {
			throw new IllegalArgumentException("accessTokenTtl deve ser exatamente PT15M");
		}
		if (!Duration.ofDays(7).equals(refreshTokenTtl)) {
			throw new IllegalArgumentException("refreshTokenTtl deve ser exatamente P7D");
		}
		if (previousPublicKey != null && previousPublicKey.isBlank()) {
			previousPublicKey = null;
		}
	}

	private static String normalizeRequired(String value, String field) {
		if (value == null || value.isBlank()) {
			throw new IllegalArgumentException(field + " é obrigatório e deve vir de secret externo");
		}
		return value.trim();
	}
}
