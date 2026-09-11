package br.com.arqueatec.backend.config;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class CorsConfigTest {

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

	private static MockHttpServletRequest requestWithOrigin(String origin) {
		MockHttpServletRequest request = new MockHttpServletRequest();
		request.addHeader("Origin", origin);
		return request;
	}

	record ProfileOrigin(String name, String origin) {
	}
}
