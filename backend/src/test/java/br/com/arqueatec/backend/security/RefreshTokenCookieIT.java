package br.com.arqueatec.backend.security;

import br.com.arqueatec.backend.config.PostgresIntegrationTest;
import br.com.arqueatec.backend.domain.auth.Role;
import br.com.arqueatec.backend.domain.auth.Usuario;
import br.com.arqueatec.backend.repository.RefreshTokenRepository;
import br.com.arqueatec.backend.repository.UsuarioRepository;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** AC-025-004/005/007/008: sessão por cookie contra PostgreSQL real. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class RefreshTokenCookieIT extends PostgresIntegrationTest {

	private static final String ORIGEM = "http://localhost:5173";

	@Autowired
	private MockMvc mockMvc;

	@Autowired
	private UsuarioRepository usuarioRepository;

	@Autowired
	private RefreshTokenRepository refreshTokenRepository;

	@Autowired
	private PasswordEncoder passwordEncoder;

	@BeforeEach
	void prepararUsuario() {
		refreshTokenRepository.deleteAll();
		usuarioRepository.deleteAll();
		Usuario admin = Usuario.criar("cookie-admin@example.com", passwordEncoder.encode("senha-segura"));
		admin.adicionarRole(Role.ADMIN);
		usuarioRepository.saveAndFlush(admin);
	}

	private static MockHttpServletRequestBuilder comCsrf(MockHttpServletRequestBuilder builder) {
		return builder.header("Origin", ORIGEM).header(AuthCsrfFilter.HEADER, "1");
	}

	private String login() throws Exception {
		MvcResult result = mockMvc.perform(post("/api/v1/auth/login")
					.contentType(MediaType.APPLICATION_JSON)
					.content("{\"email\":\"cookie-admin@example.com\",\"senha\":\"senha-segura\"}"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.refreshToken").doesNotExist())
				.andReturn();
		Cookie cookie = result.getResponse().getCookie("arq_refresh");
		assertThat(cookie).isNotNull();
		assertThat(cookie.isHttpOnly()).isTrue();
		return cookie.getValue();
	}

	@Test
	void deveRotacionarPeloCookieERevogarFamiliaNoReuso() throws Exception {
		String original = login();

		MvcResult rotacao = mockMvc.perform(comCsrf(post("/api/v1/auth/refresh"))
					.cookie(new Cookie("arq_refresh", original)))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.accessToken").isNotEmpty())
				.andReturn();
		String rotacionado = rotacao.getResponse().getCookie("arq_refresh").getValue();
		assertThat(rotacionado).isNotEqualTo(original);

		mockMvc.perform(comCsrf(post("/api/v1/auth/refresh")).cookie(new Cookie("arq_refresh", original)))
				.andExpect(status().isUnauthorized());
		mockMvc.perform(comCsrf(post("/api/v1/auth/refresh")).cookie(new Cookie("arq_refresh", rotacionado)))
				.andExpect(status().isUnauthorized());
	}

	@Test
	void logoutSemAccessTokenDeveRevogarFamilia() throws Exception {
		String refresh = login();

		mockMvc.perform(comCsrf(post("/api/v1/auth/logout")).cookie(new Cookie("arq_refresh", refresh)))
				.andExpect(status().isNoContent());
		mockMvc.perform(comCsrf(post("/api/v1/auth/refresh")).cookie(new Cookie("arq_refresh", refresh)))
				.andExpect(status().isUnauthorized());
	}

	@Test
	void refreshSemProtecaoCsrfDeveSerRecusadoSemConsumirToken() throws Exception {
		String refresh = login();

		mockMvc.perform(post("/api/v1/auth/refresh").cookie(new Cookie("arq_refresh", refresh)))
				.andExpect(status().isForbidden())
				.andExpect(jsonPath("$.code").value("CSRF_REJECTED"));
		mockMvc.perform(comCsrf(post("/api/v1/auth/refresh")).cookie(new Cookie("arq_refresh", refresh)))
				.andExpect(status().isOk());
	}
}
