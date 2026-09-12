package br.com.arqueatec.backend.security;

import br.com.arqueatec.backend.config.PostgresIntegrationTest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Testes de integração da camada de segurança e rate limiting para as rotas públicas de queimadas.
 * Cobre AC-005, AC-007 e AC-008.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class QueimadasSecurityIT extends PostgresIntegrationTest {

	@Autowired
	private MockMvc mockMvc;

	@Test
	void devePermitirAcessoPublicoGetSemAutenticacao() throws Exception {
		mockMvc.perform(get("/api/v1/public/queimadas/geometrias/ibge-2024/0/0/0.mvt"))
				.andExpect(status().isOk())
				.andExpect(header().exists("ETag"))
				.andExpect(header().string("X-Content-Type-Options", "nosniff"));
	}

	@Test
	void deveNegarMetodosNaoPermitidosSobRotasDeQueimadas() throws Exception {
		mockMvc.perform(post("/api/v1/public/queimadas/painel"))
				.andExpect(status().is4xxClientError());

		mockMvc.perform(put("/api/v1/public/queimadas/focos"))
				.andExpect(status().is4xxClientError());

		mockMvc.perform(delete("/api/v1/public/queimadas/painel"))
				.andExpect(status().is4xxClientError());
	}

	@Test
	void deveBloquearCom429QuandoLimitePorIpForExcedido() throws Exception {
		String testIp = "192.168.100.50";

		// Consome o limite de 120 requisições
		for (int i = 0; i < 120; i++) {
			mockMvc.perform(get("/api/v1/public/queimadas/geometrias/ibge-2024/0/0/0.mvt")
							.with(request -> {
								request.setRemoteAddr(testIp);
								return request;
							}))
					.andExpect(status().isOk());
		}

		// A 121ª requisição do mesmo IP deve ser rejeitada com 429 e Retry-After
		mockMvc.perform(get("/api/v1/public/queimadas/geometrias/ibge-2024/0/0/0.mvt")
						.with(request -> {
							request.setRemoteAddr(testIp);
							return request;
						}))
				.andExpect(status().isTooManyRequests())
				.andExpect(header().exists("Retry-After"))
				.andExpect(jsonPath("$.code").value("RATE_LIMIT_EXCEEDED"));
	}

	@Test
	void deveIgnorarXForwardedForNaoConfiavelParaRateLimiting() throws Exception {
		String remoteIp = "192.168.200.75";

		// Realiza 120 requisições enviando diferentes IPs no header X-Forwarded-For
		for (int i = 0; i < 120; i++) {
			mockMvc.perform(get("/api/v1/public/queimadas/geometrias/ibge-2024/0/0/0.mvt")
							.header("X-Forwarded-For", "10.0.0." + i)
							.with(request -> {
								request.setRemoteAddr(remoteIp);
								return request;
							}))
					.andExpect(status().isOk());
		}

		// A próxima requisição ainda é associada ao remoteIp e deve ser bloqueada
		mockMvc.perform(get("/api/v1/public/queimadas/geometrias/ibge-2024/0/0/0.mvt")
						.header("X-Forwarded-For", "203.0.113.199")
						.with(request -> {
							request.setRemoteAddr(remoteIp);
							return request;
						}))
				.andExpect(status().isTooManyRequests())
				.andExpect(header().exists("Retry-After"));
	}
}
