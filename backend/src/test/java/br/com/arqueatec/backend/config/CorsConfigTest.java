package br.com.arqueatec.backend.config;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class CorsConfigTest {
	@Test
	void apiAdministrativaAceitaSomenteOrigemDoPainel() {
		ApiProperties publico = new ApiProperties("Arqueatec API", "v1", "prod", List.of("https://arqueatec.com.br"), false);
		var sessao = new br.com.arqueatec.backend.security.RefreshCookieProperties(null, null, null, null,
				List.of("https://admin.arqueatec.com.br"));
		MockHttpServletRequest request = requestWithOrigin("https://arqueatec.com.br");
		request.setRequestURI("/api/v1/admin/noticias");
		CorsConfiguration config = new CorsConfig(publico, sessao).corsConfigurationSource().getCorsConfiguration(request);
		assertThat(config).isNotNull();
		assertThat(config.checkOrigin("https://arqueatec.com.br")).isNull();
		assertThat(config.checkOrigin("https://admin.arqueatec.com.br")).isEqualTo("https://admin.arqueatec.com.br");
		assertThat(config.getAllowCredentials()).isFalse();
	}

	private static final List<ProfileOrigin> PROFILES = List.of(
			new ProfileOrigin("local", "http://localhost:5173"),
			new ProfileOrigin("homolog", "https://homolog.arqueatec.com.br"),
			new ProfileOrigin("prod", "https://arqueatec.com.br"));

	@Test
	void devePermitirSomenteAOrigemAprovadaEmCadaProfile() {
		for (ProfileOrigin profile : PROFILES) {
			ApiProperties properties = new ApiProperties("Arqueatec API", "v1", profile.name(),
					List.of(profile.origin()), profile.name().equals("local"));
			CorsConfigurationSource source = new CorsConfig(properties).corsConfigurationSource();

			MockHttpServletRequest approvedRequest = requestWithOrigin(profile.origin());
			MockHttpServletRequest rejectedRequest = requestWithOrigin("https://origem-nao-aprovada.example");
			CorsConfiguration configuration = source.getCorsConfiguration(approvedRequest);

			assertThat(configuration).isNotNull();
			assertThat(configuration.checkOrigin(profile.origin())).isEqualTo(profile.origin());
			assertThat(configuration.checkOrigin(rejectedRequest.getHeader("Origin"))).isNull();
			assertThat(configuration.getAllowedOriginPatterns()).isNullOrEmpty();
		}
	}

	@Test
	void devePermitirIdempotencyKeyNoPreflightDoFormularioPublico() {
		ApiProperties properties = new ApiProperties("Arqueatec API", "v1", "homolog",
				List.of("https://homolog.arqueatec.com.br"), false);
		CorsConfiguration configuration = new CorsConfig(properties).corsConfigurationSource()
				.getCorsConfiguration(requestWithOrigin("https://homolog.arqueatec.com.br"));

		assertThat(configuration).isNotNull();
		assertThat(configuration.checkHeaders(List.of("content-type", "idempotency-key")))
				.containsExactly("content-type", "idempotency-key");
		assertThat(configuration.getAllowedMethods()).contains("POST", "OPTIONS");
	}

	@Test
	void credenciaisSomenteNaSessaoEParaAsOrigensDoProprioAmbiente() {
		ApiProperties properties = new ApiProperties("Arqueatec API", "v1", "prod",
				List.of("https://arqueatec.com.br", "https://homolog.arqueatec.com.br"), false);
		var sessao = new br.com.arqueatec.backend.security.RefreshCookieProperties(null, null, null, null,
				List.of("https://arqueatec.com.br"));
		var source = new CorsConfig(properties, sessao).corsConfigurationSource();

		MockHttpServletRequest refresh = requestWithOrigin("https://homolog.arqueatec.com.br");
		refresh.setRequestURI("/api/v1/auth/refresh");
		CorsConfiguration auth = source.getCorsConfiguration(refresh);
		assertThat(auth).isNotNull();
		assertThat(auth.getAllowCredentials()).isTrue();
		assertThat(auth.checkOrigin("https://arqueatec.com.br")).isEqualTo("https://arqueatec.com.br");
		assertThat(auth.checkOrigin("https://homolog.arqueatec.com.br")).isNull();
		assertThat(auth.checkHeaders(List.of("x-arqueatec-csrf"))).containsExactly("x-arqueatec-csrf");

		MockHttpServletRequest publica = requestWithOrigin("https://homolog.arqueatec.com.br");
		publica.setRequestURI("/api/v1/public/noticias");
		CorsConfiguration resto = source.getCorsConfiguration(publica);
		assertThat(resto).isNotNull();
		assertThat(resto.getAllowCredentials()).isFalse();
		assertThat(resto.checkOrigin("https://homolog.arqueatec.com.br")).isEqualTo("https://homolog.arqueatec.com.br");
	}

	@Test
	void devePermitirOrigemPublicaComOuSemWwwEmProducao() {
		ApiProperties properties = new ApiProperties("Arqueatec API", "v1", "prod",
				List.of("https://arqueatec.com.br", "https://www.arqueatec.com.br"), false);
		CorsConfiguration configuration = new CorsConfig(properties).corsConfigurationSource()
				.getCorsConfiguration(requestWithOrigin("https://www.arqueatec.com.br"));

		assertThat(configuration).isNotNull();
		assertThat(configuration.checkOrigin("https://arqueatec.com.br"))
				.isEqualTo("https://arqueatec.com.br");
		assertThat(configuration.checkOrigin("https://www.arqueatec.com.br"))
				.isEqualTo("https://www.arqueatec.com.br");
	}

	private static MockHttpServletRequest requestWithOrigin(String origin) {
		MockHttpServletRequest request = new MockHttpServletRequest();
		request.addHeader("Origin", origin);
		return request;
	}

	record ProfileOrigin(String name, String origin) {
	}
}
