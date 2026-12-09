package br.com.arqueatec.backend.security;

import br.com.arqueatec.backend.config.CorsConfig;
import br.com.arqueatec.backend.config.OpenApiConfig;
import br.com.arqueatec.backend.config.PropertiesConfig;
import br.com.arqueatec.backend.service.AuthService;
import br.com.arqueatec.backend.service.RefreshTokenService;
import br.com.arqueatec.backend.web.controller.AuthController;
import br.com.arqueatec.backend.web.handler.GlobalExceptionHandler;
import org.junit.jupiter.api.Test;
import org.springframework.boot.autoconfigure.EnableAutoConfiguration;
import org.springframework.context.annotation.Configuration;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.boot.autoconfigure.condition.ConditionalOnMissingBean;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.time.Clock;

import static org.mockito.Mockito.mock;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Contrato gerado da API de autenticação, inclusive esquema Bearer e erros públicos. */
@SpringBootTest(classes = AuthOpenApiContractTest.ContractConfiguration.class,
		properties = {"springdoc.api-docs.enabled=true", "springdoc.swagger-ui.enabled=false",
				"management.endpoint.health.validate-group-membership=false",
				"arqueatec.security.jwt.issuer=contract-test", "arqueatec.security.jwt.audience=contract-test",
				"arqueatec.security.jwt.key-id=contract-test", "arqueatec.security.jwt.private-key=fixture",
				"arqueatec.security.jwt.public-key=fixture", "arqueatec.security.jwt.access-token-ttl=PT15M",
				"arqueatec.security.jwt.refresh-token-ttl=P7D"})
@AutoConfigureMockMvc(addFilters = false)
@ActiveProfiles("test")
class AuthOpenApiContractTest {

	@Autowired
	private MockMvc mockMvc;

	@Test
	void deveDocumentarEndpointsTokensBearerEErrosSemSchemasSensíveis() throws Exception {
		mockMvc.perform(get("/v3/api-docs").accept("application/json"))
				.andExpect(status().isOk())
				.andExpect(content().contentTypeCompatibleWith("application/json"))
				.andExpect(jsonPath("$.paths['/api/v1/auth/login'].post").exists())
				.andExpect(jsonPath("$.paths['/api/v1/auth/login'].post.responses['200']").exists())
				.andExpect(jsonPath("$.paths['/api/v1/auth/login'].post.responses['400']").exists())
				.andExpect(jsonPath("$.paths['/api/v1/auth/login'].post.responses['401']").exists())
				.andExpect(jsonPath("$.paths['/api/v1/auth/login'].post.responses['429']").exists())
				.andExpect(jsonPath("$.paths['/api/v1/auth/refresh'].post.responses['200']").exists())
				.andExpect(jsonPath("$.paths['/api/v1/auth/refresh'].post.responses['401']").exists())
				.andExpect(jsonPath("$.paths['/api/v1/auth/refresh'].post.responses['403']").exists())
				.andExpect(jsonPath("$.paths['/api/v1/auth/refresh'].post.requestBody").doesNotExist())
				.andExpect(jsonPath("$.paths['/api/v1/auth/logout'].post.responses['204']").exists())
				.andExpect(jsonPath("$.paths['/api/v1/auth/logout'].post.responses['403']").exists())
				.andExpect(jsonPath("$.paths['/api/v1/auth/logout'].post.requestBody").doesNotExist())
				.andExpect(jsonPath("$.components.securitySchemes.bearerAuth.type").value("http"))
				.andExpect(jsonPath("$.components.securitySchemes.bearerAuth.scheme").value("bearer"))
				.andExpect(jsonPath("$.components.securitySchemes.bearerAuth.bearerFormat").value("JWT"))
				.andExpect(jsonPath("$.components.schemas.LoginResponse.properties.senha").doesNotExist())
				.andExpect(jsonPath("$.components.schemas.LoginResponse.properties.senhaHash").doesNotExist())
				.andExpect(jsonPath("$.components.schemas.LoginResponse.properties.email").doesNotExist())
				.andExpect(jsonPath("$.components.schemas.LoginResponse.properties.refreshToken").doesNotExist())
				.andExpect(jsonPath("$.components.schemas.TokenResponse.properties.refreshToken").doesNotExist());
	}

	@Configuration(proxyBeanMethods = false)
	@EnableAutoConfiguration(excludeName = {
			"org.springframework.boot.jdbc.autoconfigure.DataSourceAutoConfiguration",
			"org.springframework.boot.jdbc.autoconfigure.DataSourceTransactionManagerAutoConfiguration",
			"org.springframework.boot.jdbc.autoconfigure.JdbcTemplateAutoConfiguration",
			"org.springframework.boot.hibernate.autoconfigure.HibernateJpaAutoConfiguration",
			"org.springframework.boot.data.jpa.autoconfigure.DataJpaRepositoriesAutoConfiguration",
			"org.springframework.boot.liquibase.autoconfigure.LiquibaseAutoConfiguration"
	})
	@Import({PropertiesConfig.class, CorsConfig.class, OpenApiConfig.class, GlobalExceptionHandler.class})
	static class ContractConfiguration {
		@Bean
		AuthService authService() {
			return mock(AuthService.class);
		}

		@Bean
		RefreshTokenService refreshTokenService() {
			return mock(RefreshTokenService.class);
		}

		@Bean
		LoginRateLimitService rateLimitService() {
			return mock(LoginRateLimitService.class);
		}

		@Bean
		JwtService jwtService() {
			JwtService service = mock(JwtService.class);
			org.mockito.Mockito.when(service.decoder()).thenReturn(mock(org.springframework.security.oauth2.jwt.JwtDecoder.class));
			return service;
		}

		@Bean
		JwtProperties jwtProperties() {
			return new JwtProperties("contract-test", "contract-test", "contract-test", "fixture", "fixture", null,
					java.time.Duration.ofMinutes(15), java.time.Duration.ofDays(7));
		}

		@Bean
		Clock clock() {
			return Clock.systemUTC();
		}

		@Bean
		AuthController authController(AuthService authService, RefreshTokenService refreshTokenService,
				LoginRateLimitService rateLimitService, JwtService jwtService, JwtProperties jwtProperties, Clock clock) {
			return new AuthController(authService, refreshTokenService, rateLimitService, jwtService, jwtProperties,
					mock(RefreshCookieFactory.class), mock(br.com.arqueatec.backend.observability.OperationalMetrics.class),
					clock);
		}
	}
}
