package br.com.arqueatec.backend.config;

import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Bean;
import br.com.arqueatec.backend.security.RefreshCookieProperties;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.util.List;

/**
 * Publica a allowlist CORS específica do profile ativo para MVC e Security.
 * Credenciais são permitidas SOMENTE em {@code /api/v1/auth/**} e SOMENTE para as origens de
 * sessão do próprio ambiente ({@code refresh-cookie.allowed-origins}). As rotas administrativas
 * também aceitam apenas essas origens, sem cookies; a API pública usa sua própria allowlist.
 */
@Configuration
public class CorsConfig implements WebMvcConfigurer {

	private static final List<String> ALLOWED_METHODS = List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS");
	private static final List<String> ALLOWED_HEADERS = List.of(
			"Authorization", "Content-Type", "Accept", "Origin", "X-Requested-With", "X-Correlation-Id",
			"Idempotency-Key", "X-Arqueatec-Csrf");
	private static final String CAMINHO_AUTH = "/api/v1/auth/**";
	private static final String CAMINHO_ADMIN = "/api/v1/admin/**";
	private final ApiProperties apiProperties;
	private final RefreshCookieProperties refreshCookieProperties;

	/**
	 * As origens de sessão vêm de {@code refresh-cookie.allowed-origins}. Sem a configuração
	 * (contextos mínimos de teste), nenhuma origem recebe credenciais (fail-closed).
	 */
	@Autowired
	public CorsConfig(ApiProperties apiProperties, ObjectProvider<RefreshCookieProperties> refreshCookieProperties) {
		this(apiProperties, refreshCookieProperties.getIfAvailable(
				() -> new RefreshCookieProperties(null, null, null, null, null)));
	}

	public CorsConfig(ApiProperties apiProperties, RefreshCookieProperties refreshCookieProperties) {
		this.apiProperties = apiProperties;
		this.refreshCookieProperties = refreshCookieProperties;
	}

	/** Compatível com testes que não exercitam a sessão: nenhuma origem pode usar credenciais. */
	public CorsConfig(ApiProperties apiProperties) {
		this(apiProperties, new RefreshCookieProperties(null, null, null, null, null));
	}

	@Override
	public void addCorsMappings(CorsRegistry registry) {
		registry.addMapping(CAMINHO_AUTH)
				.allowedOrigins(refreshCookieProperties.allowedOrigins().toArray(String[]::new))
				.allowedMethods("POST", "OPTIONS")
				.allowedHeaders(ALLOWED_HEADERS.toArray(String[]::new))
				.exposedHeaders(CorrelationHeaders.NAME)
				.allowCredentials(true)
				.maxAge(3600);
		registry.addMapping(CAMINHO_ADMIN)
				.allowedOrigins(refreshCookieProperties.allowedOrigins().toArray(String[]::new))
				.allowedMethods(ALLOWED_METHODS.toArray(String[]::new))
				.allowedHeaders(ALLOWED_HEADERS.toArray(String[]::new))
				.exposedHeaders(CorrelationHeaders.NAME)
				.allowCredentials(false)
				.maxAge(3600);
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
		CorsConfiguration sessao = new CorsConfiguration();
		sessao.setAllowedOrigins(refreshCookieProperties.allowedOrigins());
		sessao.setAllowedMethods(List.of("POST", "OPTIONS"));
		sessao.setAllowedHeaders(ALLOWED_HEADERS);
		sessao.setExposedHeaders(List.of(CorrelationHeaders.NAME));
		sessao.setAllowCredentials(true);
		sessao.setMaxAge(3600L);

		CorsConfiguration administrativo = new CorsConfiguration();
		administrativo.setAllowedOrigins(refreshCookieProperties.allowedOrigins());
		administrativo.setAllowedMethods(ALLOWED_METHODS);
		administrativo.setAllowedHeaders(ALLOWED_HEADERS);
		administrativo.setExposedHeaders(List.of(CorrelationHeaders.NAME));
		administrativo.setAllowCredentials(false);
		administrativo.setMaxAge(3600L);

		CorsConfiguration configuration = new CorsConfiguration();
		configuration.setAllowedOrigins(apiProperties.corsAllowedOrigins());
		configuration.setAllowedMethods(ALLOWED_METHODS);
		configuration.setAllowedHeaders(ALLOWED_HEADERS);
		configuration.setExposedHeaders(List.of(CorrelationHeaders.NAME));
		configuration.setAllowCredentials(false);
		configuration.setMaxAge(3600L);

		UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
		// Ordem importa: o padrão mais específico vem primeiro.
		source.registerCorsConfiguration(CAMINHO_AUTH, sessao);
		source.registerCorsConfiguration(CAMINHO_ADMIN, administrativo);
		source.registerCorsConfiguration("/**", configuration);
		return source;
	}

	private static final class CorrelationHeaders {
		private static final String NAME = "X-Correlation-Id";

		private CorrelationHeaders() {
		}
	}
}
