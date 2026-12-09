package br.com.arqueatec.backend.security;

import br.com.arqueatec.backend.domain.auth.Role;
import br.com.arqueatec.backend.domain.auth.Usuario;
import com.nimbusds.jose.jwk.JWKSet;
import com.nimbusds.jose.jwk.RSAKey;
import com.nimbusds.jose.jwk.source.ImmutableJWKSet;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.OAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2TokenValidatorResult;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.security.oauth2.jwt.JwtValidators;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;
import org.springframework.security.oauth2.jose.jws.SignatureAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.security.KeyFactory;
import java.security.KeyPair;
import java.security.NoSuchAlgorithmException;
import java.security.PrivateKey;
import java.security.PublicKey;
import java.security.interfaces.RSAPrivateKey;
import java.security.interfaces.RSAPublicKey;
import java.security.spec.PKCS8EncodedKeySpec;
import java.security.spec.X509EncodedKeySpec;
import java.time.Instant;
import java.util.Base64;
import java.util.Collection;
import java.util.List;
import java.util.Objects;
import java.util.UUID;

/** Emissor e validador de access tokens RS256 sem claims de PII. */
@Service
public class JwtService {

	private final JwtProperties properties;
	private volatile JwtEncoder encoder;
	private volatile List<JwtDecoder> decoders;

	public JwtService(JwtProperties properties) {
		this.properties = Objects.requireNonNull(properties, "properties");
		if (isUnresolvedPlaceholder(properties.privateKey()) || isUnresolvedPlaceholder(properties.publicKey())) {
			// Profiles usados apenas para documentação podem não carregar secrets; o primeiro uso de auth valida-os.
			this.decoders = List.of();
		} else {
			initializeCryptography();
		}
	}

	public String emitirAccessToken(Usuario usuario, Instant agora) {
		initializeCryptography();
		Objects.requireNonNull(usuario, "usuario");
		Objects.requireNonNull(agora, "agora");
		List<String> roles = usuario.getRoles().stream()
				.map(role -> role.getRole().name())
				.sorted()
				.toList();
		Instant expiracao = expiracaoAccessToken(agora);
		JwtClaimsSet claims = JwtClaimsSet.builder()
				.subject(usuario.getPublicId().toString())
				.issuer(properties.issuer())
				.audience(List.of(properties.audience()))
				.issuedAt(agora)
				.notBefore(agora)
				.expiresAt(expiracao)
				.id(UUID.randomUUID().toString())
				.claim("roles", roles)
				.build();
		JwsHeader header = JwsHeader.with(SignatureAlgorithm.RS256)
				.keyId(properties.keyId())
				.build();
		return encoder.encode(JwtEncoderParameters.from(header, claims)).getTokenValue();
	}

	/** Instante de expiração informado ao cliente, igual ao claim exp do JWT. */
	public Instant expiracaoAccessToken(Instant agora) {
		return Objects.requireNonNull(agora, "agora").plus(properties.accessTokenTtl());
	}

	public Jwt validar(String token) {
		initializeCryptography();
		if (token == null || token.isBlank()) {
			throw new IllegalArgumentException("JWT ausente");
		}
		RuntimeException ultimaFalha = null;
		for (JwtDecoder decoder : decoders) {
			try {
				return decoder.decode(token);
			} catch (RuntimeException exception) {
				ultimaFalha = exception;
			}
		}
		throw new IllegalArgumentException("JWT inválido", ultimaFalha);
	}

	/** Decoder configurado para o pipeline resource server, incluindo a chave anterior em rotação. */
	public JwtDecoder decoder() {
		return token -> {
			initializeCryptography();
			JwtException ultimaFalha = null;
			for (JwtDecoder decoder : decoders) {
				try {
					return decoder.decode(token);
				} catch (JwtException exception) {
					ultimaFalha = exception;
				}
			}
			throw ultimaFalha == null ? new JwtException("JWT inválido") : ultimaFalha;
		};
	}

	private void initializeCryptography() {
		if (encoder != null && decoders != null && !decoders.isEmpty()) {
			return;
		}
		synchronized (this) {
			if (encoder != null && decoders != null && !decoders.isEmpty()) {
				return;
			}
			RSAPrivateKey privateKey = parsePrivateKey(properties.privateKey());
			RSAPublicKey currentPublicKey = parsePublicKey(properties.publicKey());
			RSAKey signingKey = new RSAKey.Builder(currentPublicKey)
					.privateKey(privateKey)
					.keyID(properties.keyId())
					.build();
			encoder = new NimbusJwtEncoder(new ImmutableJWKSet<>(new JWKSet(signingKey)));
			decoders = buildDecoders(currentPublicKey, properties.previousPublicKey());
		}
	}

	private static boolean isUnresolvedPlaceholder(String value) {
		return value != null && value.startsWith("${") && value.endsWith("}");
	}

	private List<JwtDecoder> buildDecoders(RSAPublicKey current, String previousPem) {
		JwtDecoder currentDecoder = decoder(current);
		if (previousPem == null || previousPem.isBlank()) {
			return List.of(currentDecoder);
		}
		return List.of(currentDecoder, decoder(parsePublicKey(previousPem)));
	}

	private JwtDecoder decoder(RSAPublicKey publicKey) {
		NimbusJwtDecoder decoder = NimbusJwtDecoder.withPublicKey(publicKey).signatureAlgorithm(SignatureAlgorithm.RS256).build();
		OAuth2TokenValidator<Jwt> standard = JwtValidators.createDefaultWithIssuer(properties.issuer());
		OAuth2TokenValidator<Jwt> audience = jwt -> jwt.getAudience().contains(properties.audience())
				? OAuth2TokenValidatorResult.success()
				: OAuth2TokenValidatorResult.failure(new OAuth2Error("invalid_token", "audience inválida", null));
		OAuth2TokenValidator<Jwt> keyId = jwt -> properties.keyId().equals(jwt.getHeaders().get("kid"))
				? OAuth2TokenValidatorResult.success()
				: OAuth2TokenValidatorResult.failure(new OAuth2Error("invalid_token", "kid inválido", null));
		decoder.setJwtValidator(new DelegatingOAuth2TokenValidator<>(standard, audience, keyId));
		return decoder;
	}

	private static RSAPrivateKey parsePrivateKey(String pem) {
		try {
			byte[] encoded = decodePem(pem, "PRIVATE KEY");
			PrivateKey key = KeyFactory.getInstance("RSA").generatePrivate(new PKCS8EncodedKeySpec(encoded));
			return (RSAPrivateKey) key;
		} catch (Exception exception) {
			throw new IllegalStateException("Chave privada JWT inválida", exception);
		}
	}

	private static RSAPublicKey parsePublicKey(String pem) {
		try {
			byte[] encoded = decodePem(pem, "PUBLIC KEY");
			PublicKey key = KeyFactory.getInstance("RSA").generatePublic(new X509EncodedKeySpec(encoded));
			return (RSAPublicKey) key;
		} catch (Exception exception) {
			throw new IllegalStateException("Chave pública JWT inválida", exception);
		}
	}

	private static byte[] decodePem(String pem, String type) {
		String normalized = Objects.requireNonNull(pem, "pem").trim()
				.replace("-----BEGIN " + type + "-----", "")
				.replace("-----END " + type + "-----", "")
				.replaceAll("\\s", "");
		return Base64.getDecoder().decode(normalized.getBytes(StandardCharsets.US_ASCII));
	}
}
