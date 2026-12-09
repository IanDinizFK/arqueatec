package br.com.arqueatec.backend.security;

import br.com.arqueatec.backend.config.ApiProperties;
import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.time.Instant;
import java.util.Objects;
import java.util.Set;

/**
 * Cria os cookies {@code HttpOnly} do refresh token. O valor nunca é registrado em log.
 * Cookie sem {@code Secure} só é aceito no ambiente {@code local} (inclui o perfil de teste).
 */
@Component
public class RefreshCookieFactory {

	private static final Set<String> AMBIENTES_SEM_TLS = Set.of("local");

	private final RefreshCookieProperties properties;

	public RefreshCookieFactory(RefreshCookieProperties properties, ApiProperties apiProperties) {
		this.properties = Objects.requireNonNull(properties, "properties");
		if (!Boolean.TRUE.equals(properties.secure())
				&& !AMBIENTES_SEM_TLS.contains(apiProperties.environment())) {
			throw new IllegalStateException("Cookie de refresh sem Secure é proibido fora do ambiente local");
		}
	}

	public String nome() {
		return properties.name();
	}

	/** Cookie com o refresh emitido, expirando junto com ele. */
	public ResponseCookie emitir(String refreshToken, Instant expiraEm, Instant agora) {
		Objects.requireNonNull(refreshToken, "refreshToken");
		Duration maxAge = Duration.between(agora, expiraEm);
		return base(refreshToken).maxAge(maxAge.isNegative() ? Duration.ZERO : maxAge).build();
	}

	/** Cookie vazio com {@code Max-Age=0}, que remove o refresh do navegador. */
	public ResponseCookie limpar() {
		return base("").maxAge(Duration.ZERO).build();
	}

	private ResponseCookie.ResponseCookieBuilder base(String valor) {
		return ResponseCookie.from(properties.name(), valor)
				.httpOnly(true)
				.secure(Boolean.TRUE.equals(properties.secure()))
				.sameSite(properties.sameSite())
				.path(properties.path());
	}
}
