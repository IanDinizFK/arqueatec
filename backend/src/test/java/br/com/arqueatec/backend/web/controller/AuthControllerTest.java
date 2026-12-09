package br.com.arqueatec.backend.web.controller;

import br.com.arqueatec.backend.domain.auth.Role;
import br.com.arqueatec.backend.domain.auth.Usuario;
import br.com.arqueatec.backend.config.PropertiesConfig;
import br.com.arqueatec.backend.observability.CorrelationContext;
import br.com.arqueatec.backend.repository.UsuarioRepository;
import br.com.arqueatec.backend.security.InvalidCredentialsException;
import br.com.arqueatec.backend.security.InvalidRefreshTokenException;
import br.com.arqueatec.backend.security.JwtProperties;
import br.com.arqueatec.backend.security.JwtService;
import br.com.arqueatec.backend.security.LoginRateLimitExceededException;
import br.com.arqueatec.backend.security.LoginRateLimitService;
import br.com.arqueatec.backend.service.AuthService;
import br.com.arqueatec.backend.service.RefreshTokenService;
import br.com.arqueatec.backend.web.handler.GlobalExceptionHandler;
import br.com.arqueatec.backend.observability.OperationalMetrics;
import br.com.arqueatec.backend.security.RefreshCookieFactory;
import br.com.arqueatec.backend.security.RefreshCookieProperties;
import br.com.arqueatec.backend.config.ApiProperties;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.UUID;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.hamcrest.Matchers.allOf;
import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = AuthController.class)
@AutoConfigureMockMvc(addFilters = false)
@Import({GlobalExceptionHandler.class, CorrelationContext.class, PropertiesConfig.class, AuthControllerTest.ClockConfiguration.class,
		AuthControllerTest.AuthControllerConfiguration.class})
class AuthControllerTest {

	private static final Instant AGORA = Instant.parse("2026-09-07T06:00:00Z");

	@org.springframework.beans.factory.annotation.Autowired
	private MockMvc mockMvc;

	@MockitoBean
	private AuthService authService;

	@MockitoBean
	private RefreshTokenService refreshTokenService;

	@MockitoBean
	private LoginRateLimitService rateLimitService;

	@MockitoBean
	private JwtService jwtService;

	@MockitoBean
	private JwtProperties jwtProperties;

	@MockitoBean
	private UsuarioRepository usuarioRepository;

	@MockitoBean
	private OperationalMetrics metrics;

	@Test
	void deveRetornarLoginSemExporSenhaHashOuTokenIndevido() throws Exception {
		Usuario usuario = Usuario.criar("admin@example.com", "hash-secreto");
		usuario.adicionarRole(Role.ADMIN);
		var result = new AuthService.AuthenticationResult(usuario, "access.jwt", AGORA,
				AGORA.plusSeconds(604800), "refresh.opaco");
		when(authService.autenticar("Admin@Example.com", "senha-segura", AGORA)).thenReturn(result);

		mockMvc.perform(post("/api/v1/auth/login")
					.contentType(MediaType.APPLICATION_JSON)
					.content("{\"email\":\"Admin@Example.com\",\"senha\":\"senha-segura\"}"))
				.andExpect(status().isOk())
				.andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
				.andExpect(jsonPath("$.accessToken").value("access.jwt"))
				.andExpect(jsonPath("$.refreshToken").doesNotExist())
				.andExpect(jsonPath("$.refreshTokenExpiresAt").doesNotExist())
				.andExpect(header().string("Set-Cookie", allOf(
						containsString("arq_refresh=refresh.opaco"), containsString("HttpOnly"),
						containsString("Secure"), containsString("SameSite=Strict"),
						containsString("Path=/api/v1/auth"), containsString("Max-Age=604800"))))
				.andExpect(content().string(org.hamcrest.Matchers.not(containsString("refresh.opaco"))))
				.andExpect(jsonPath("$.usuario.publicId").value(usuario.getPublicId().toString()))
				.andExpect(jsonPath("$.usuario.roles[0]").value("ADMIN"))
				.andExpect(jsonPath("$.senha").doesNotExist())
				.andExpect(jsonPath("$.senhaHash").doesNotExist())
				.andExpect(jsonPath("$.hash-secreto").doesNotExist());
		verify(rateLimitService).exigirPermissao("Admin@Example.com", AGORA);
	}

	@Test
	void deveRetornar400ParaPayloadInvalido() throws Exception {
		mockMvc.perform(post("/api/v1/auth/login")
					.contentType(MediaType.APPLICATION_JSON)
					.content("{\"email\":\"invalido\",\"senha\":\"curta\"}"))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
				.andExpect(jsonPath("$.fieldErrors").isArray());
	}

	@Test
	void deveRetornar401ParaCredenciaisERefreshInvalidos() throws Exception {
		when(authService.autenticar(any(), any(), any())).thenThrow(new InvalidCredentialsException());
		mockMvc.perform(post("/api/v1/auth/login")
					.contentType(MediaType.APPLICATION_JSON)
					.content("{\"email\":\"admin@example.com\",\"senha\":\"senha-segura\"}"))
				.andExpect(status().isUnauthorized())
				.andExpect(jsonPath("$.code").value("AUTHENTICATION_FAILED"))
				.andExpect(jsonPath("$.message").value("Autenticação inválida."));

		when(refreshTokenService.rotacionar(any(), any())).thenThrow(new InvalidRefreshTokenException());
		mockMvc.perform(post("/api/v1/auth/refresh").cookie(new Cookie("arq_refresh", "refresh-invalido")))
				.andExpect(status().isUnauthorized())
				.andExpect(jsonPath("$.code").value("AUTHENTICATION_FAILED"))
				.andExpect(header().string("Set-Cookie", allOf(containsString("arq_refresh="),
						containsString("Max-Age=0"))));
		verify(metrics).authRefreshInvalid();
	}

	@Test
	void deveRecusarRefreshSemCookieSemConsultarServico() throws Exception {
		mockMvc.perform(post("/api/v1/auth/refresh"))
				.andExpect(status().isUnauthorized())
				.andExpect(jsonPath("$.code").value("AUTHENTICATION_FAILED"));
		verify(refreshTokenService, never()).rotacionar(any(), any());
	}

	@Test
	void deveRetornar429QuandoRateLimitExcedido() throws Exception {
		doThrow(new LoginRateLimitExceededException()).when(rateLimitService).exigirPermissao(any(), any());

		mockMvc.perform(post("/api/v1/auth/login")
					.contentType(MediaType.APPLICATION_JSON)
					.content("{\"email\":\"admin@example.com\",\"senha\":\"senha-segura\"}"))
				.andExpect(status().isTooManyRequests())
				.andExpect(jsonPath("$.code").value("RATE_LIMIT_EXCEEDED"));
	}

	@Test
	void deveRotacionarRefreshDoCookieEEncerrarLogoutCom204() throws Exception {
		Usuario usuario = Usuario.criar("admin@example.com", "hash");
		usuario.adicionarRole(Role.ADMIN);
		when(refreshTokenService.rotacionar("refresh-antigo", AGORA)).thenReturn(
				new RefreshTokenService.RotatedRefreshToken(usuario, "refresh-novo", AGORA.plusSeconds(604800),
						UUID.randomUUID()));
		when(jwtProperties.accessTokenTtl()).thenReturn(java.time.Duration.ofMinutes(15));
		when(jwtService.emitirAccessToken(usuario, AGORA)).thenReturn("access-novo");

		mockMvc.perform(post("/api/v1/auth/refresh").cookie(new Cookie("arq_refresh", "refresh-antigo")))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.accessToken").value("access-novo"))
				.andExpect(jsonPath("$.accessTokenExpiresAt").value("2026-09-07T06:15:00Z"))
				.andExpect(jsonPath("$.usuario.roles[0]").value("ADMIN"))
				.andExpect(jsonPath("$.refreshToken").doesNotExist())
				.andExpect(header().string("Set-Cookie", allOf(containsString("arq_refresh=refresh-novo"),
						containsString("HttpOnly"))));
		verify(metrics).authRefreshSuccess();

		mockMvc.perform(post("/api/v1/auth/logout").cookie(new Cookie("arq_refresh", "refresh-novo")))
				.andExpect(status().isNoContent())
				.andExpect(content().string(""))
				.andExpect(header().string("Set-Cookie", containsString("Max-Age=0")));
		verify(refreshTokenService).revogar("refresh-novo", AGORA);
	}

	@Test
	void logoutSemCookieDeveSerIdempotente() throws Exception {
		mockMvc.perform(post("/api/v1/auth/logout"))
				.andExpect(status().isNoContent())
				.andExpect(header().string("Set-Cookie", containsString("Max-Age=0")));
		verify(refreshTokenService, never()).revogar(any(), any());
	}

	@TestConfiguration(proxyBeanMethods = false)
	static class ClockConfiguration {
		@Bean
		Clock clock() {
			return Clock.fixed(AGORA, ZoneOffset.UTC);
		}
	}

	@TestConfiguration(proxyBeanMethods = false)
	static class AuthControllerConfiguration {
		@Bean
		RefreshCookieFactory refreshCookieFactory() {
			return new RefreshCookieFactory(new RefreshCookieProperties(null, null, null, null, null),
					new ApiProperties("Arqueatec API", "v1", "prod", java.util.List.of("https://arqueatec.com.br"), false));
		}

		@Bean
		AuthController authController(AuthService authService, RefreshTokenService refreshTokenService,
				LoginRateLimitService rateLimitService, JwtService jwtService, JwtProperties jwtProperties,
				RefreshCookieFactory refreshCookieFactory, OperationalMetrics metrics, Clock clock) {
			return new AuthController(authService, refreshTokenService, rateLimitService, jwtService, jwtProperties,
					refreshCookieFactory, metrics, clock);
		}
	}
}
