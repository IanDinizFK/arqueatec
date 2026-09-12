package br.com.arqueatec.backend.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.util.List;

/** Publica a allowlist CORS específica do profile ativo para MVC e Security. */
@Configuration
public class CorsConfig implements WebMvcConfigurer {

	private static final List<String> ALLOWED_METHODS = List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS");
	private static final List<String> ALLOWED_HEADERS = List.of(
			"Authorization", "Content-Type", "Accept", "Origin", "X-Requested-With", "X-Correlation-Id");
	private final ApiProperties apiProperties;

	public CorsConfig(ApiProperties apiProperties) {
		this.apiProperties = apiProperties;
	}

	@Override
	public void addCorsMappings(CorsRegistry registry) {
		registry.addMapping("/**")
				.allowedOrigins(apiProperties.corsAllowedOrigins().toArray(String[]::new))
				.allowedMethods(ALLOWED_METHODS.toArray(String[]::new))
				.allowedHeaders(ALLOWED_HEADERS.toArray(String[]::new))
				.exposedHeaders(CorrelationHeaders.NAME)
				.allowCredentials(false)
				.maxAge(3600);
	}

	@Bean
	public CorsConfigurationSource corsConfigurationSource() {
		CorsConfiguration configuration = new CorsConfiguration();
		configuration.setAllowedOrigins(apiProperties.corsAllowedOrigins());
		configuration.setAllowedMethods(ALLOWED_METHODS);
		configuration.setAllowedHeaders(ALLOWED_HEADERS);
		configuration.setExposedHeaders(List.of(CorrelationHeaders.NAME));
		configuration.setAllowCredentials(false);
		configuration.setMaxAge(3600L);

		UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
		source.registerCorsConfiguration("/**", configuration);
		return source;
	}

	private static final class CorrelationHeaders {
		private static final String NAME = "X-Correlation-Id";

		private CorrelationHeaders() {
		}
	}
}
