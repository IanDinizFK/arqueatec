package br.com.arqueatec.backend.security;

import br.com.arqueatec.backend.config.ApiProperties;
import org.junit.jupiter.api.Test;
import org.springframework.http.ResponseCookie;

import java.time.Instant;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** AC-025-007: atributos do cookie de refresh por ambiente. */
class RefreshCookieFactoryTest {

	private static final Instant AGORA = Instant.parse("2026-11-11T12:00:00Z");

	private static ApiProperties ambiente(String nome) {
		return new ApiProperties("Arqueatec API", "v1", nome, List.of("https://arqueatec.com.br"), false);
	}

	@Test
	void deveEmitirCookieHttpOnlySecureStrictComCaminhoRestrito() {
		RefreshCookieFactory factory = new RefreshCookieFactory(new RefreshCookieProperties(null, null, null, null, null),
				ambiente("prod"));

		ResponseCookie cookie = factory.emitir("token-opaco", AGORA.plusSeconds(604800), AGORA);

		assertThat(cookie.getName()).isEqualTo("arq_refresh");
		assertThat(cookie.getValue()).isEqualTo("token-opaco");
		assertThat(cookie.isHttpOnly()).isTrue();
		assertThat(cookie.isSecure()).isTrue();
		assertThat(cookie.getSameSite()).isEqualTo("Strict");
		assertThat(cookie.getPath()).isEqualTo("/api/v1/auth");
		assertThat(cookie.getMaxAge().getSeconds()).isEqualTo(604800);
		assertThat(cookie.getDomain()).isNull();
	}

	@Test
	void deveLimparCookieComMaxAgeZero() {
		RefreshCookieFactory factory = new RefreshCookieFactory(new RefreshCookieProperties(null, null, null, null, null),
				ambiente("prod"));

		ResponseCookie cookie = factory.limpar();

		assertThat(cookie.getValue()).isEmpty();
		assertThat(cookie.getMaxAge().getSeconds()).isZero();
		assertThat(cookie.isHttpOnly()).isTrue();
		assertThat(cookie.getPath()).isEqualTo("/api/v1/auth");
	}

	@Test
	void naoDeveEmitirMaxAgeNegativoParaRefreshJaExpirado() {
		RefreshCookieFactory factory = new RefreshCookieFactory(new RefreshCookieProperties(null, null, null, null, null),
				ambiente("prod"));

		assertThat(factory.emitir("t", AGORA.minusSeconds(10), AGORA).getMaxAge().getSeconds()).isZero();
	}

	@Test
	void deveRecusarCookieSemSecureForaDoAmbienteLocal() {
		RefreshCookieProperties inseguro = new RefreshCookieProperties(null, false, null, null, null);

		assertThatThrownBy(() -> new RefreshCookieFactory(inseguro, ambiente("homolog")))
				.isInstanceOf(IllegalStateException.class);
		assertThatThrownBy(() -> new RefreshCookieFactory(inseguro, ambiente("prod")))
				.isInstanceOf(IllegalStateException.class);
		assertThat(new RefreshCookieFactory(inseguro, ambiente("local")).limpar().isSecure()).isFalse();
	}
}
