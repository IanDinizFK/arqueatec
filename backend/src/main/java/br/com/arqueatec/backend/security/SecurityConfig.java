package br.com.arqueatec.backend.security;

import br.com.arqueatec.backend.observability.OperationalMetrics;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import tools.jackson.databind.ObjectMapper;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.web.SecurityFilterChain;

import java.time.Clock;

/** Matriz stateless de autorização da API; toda rota não listada é negada. */
@Configuration
@EnableMethodSecurity
@EnableConfigurationProperties({JwtProperties.class, AuthProperties.class})
public class SecurityConfig {

	@Bean
	Clock systemClock() {
		return Clock.systemUTC();
	}

	@Bean
	PasswordEncoder passwordEncoder(AuthProperties properties) {
		return new BCryptPasswordEncoder(properties.bcryptStrength());
	}

	@Bean
	JwtDecoder jwtDecoder(JwtService jwtService) {
		return jwtService.decoder();
	}

	@Bean
	SecurityFilterChain securityFilterChain(HttpSecurity http, JwtDecoder jwtDecoder,
			JwtAuthenticationConverter jwtAuthenticationConverter,
			ApiAuthenticationEntryPoint authenticationEntryPoint,
			ApiAccessDeniedHandler accessDeniedHandler,
			QueimadasRateLimiter queimadasRateLimiter, RefreshCookieProperties refreshCookieProperties,
			ObjectMapper objectMapper, OperationalMetrics metrics) throws Exception {
		// Não é bean: evita o registro automático fora da cadeia do Spring Security.
		AuthCsrfFilter authCsrfFilter = new AuthCsrfFilter(refreshCookieProperties.allowedOrigins(), objectMapper, metrics);
		http
				.cors(org.springframework.security.config.Customizer.withDefaults())
				.csrf(csrf -> csrf.disable())
				.sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
				.exceptionHandling(exceptions -> exceptions
						.authenticationEntryPoint(authenticationEntryPoint)
						.accessDeniedHandler(accessDeniedHandler))
				.addFilterBefore(queimadasRateLimiter, org.springframework.security.oauth2.server.resource.web.authentication.BearerTokenAuthenticationFilter.class)
				.addFilterBefore(authCsrfFilter, org.springframework.security.oauth2.server.resource.web.authentication.BearerTokenAuthenticationFilter.class)
				.authorizeHttpRequests(authorize -> authorize
						.requestMatchers(HttpMethod.POST, "/api/v1/auth/login", "/api/v1/auth/refresh", "/api/v1/auth/logout").permitAll()
						.requestMatchers(HttpMethod.GET, "/api/v1/public/imagens/**").permitAll()
						.requestMatchers(HttpMethod.GET, "/api/v1/public/noticias/**").permitAll()
						.requestMatchers(HttpMethod.GET, "/api/v1/public/queimadas/**").permitAll()
						.requestMatchers(HttpMethod.GET, "/api/v1/public/**").permitAll()
						.requestMatchers(HttpMethod.POST, "/api/v1/public/contatos").permitAll()
						.requestMatchers("/actuator/health", "/actuator/health/**").permitAll()
						.requestMatchers("/v3/api-docs", "/v3/api-docs/**", "/swagger-ui.html", "/swagger-ui/**").permitAll()
						.requestMatchers("/api/v1/admin/imagens/**").hasRole("ADMIN")
						.requestMatchers("/api/v1/admin/noticias/**").hasRole("ADMIN")
						.requestMatchers("/api/v1/admin/colaboradores/**").hasRole("ADMIN")
						.requestMatchers("/api/v1/admin/**").hasRole("ADMIN")
						.anyRequest().denyAll())
				.oauth2ResourceServer(oauth2 -> oauth2
						.authenticationEntryPoint(authenticationEntryPoint)
						.jwt(jwt -> jwt.decoder(jwtDecoder).jwtAuthenticationConverter(jwtAuthenticationConverter)));
		return http.build();
	}
}
