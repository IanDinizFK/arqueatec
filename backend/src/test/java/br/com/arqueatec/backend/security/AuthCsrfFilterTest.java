package br.com.arqueatec.backend.security;

import br.com.arqueatec.backend.observability.OperationalMetrics;
import jakarta.servlet.FilterChain;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import tools.jackson.databind.json.JsonMapper;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;

/** AC-025-008: refresh e logout exigem Origin permitido e cabeçalho CSRF. */
class AuthCsrfFilterTest {

	private static final String ORIGEM = "https://arqueatec.com.br";

	private OperationalMetrics metrics;
	private AuthCsrfFilter filter;
	private FilterChain chain;

	@BeforeEach
	void preparar() {
		metrics = mock(OperationalMetrics.class);
		chain = mock(FilterChain.class);
		filter = new AuthCsrfFilter(List.of(ORIGEM), JsonMapper.builder().build(), metrics);
	}

	private static MockHttpServletRequest requisicao(String metodo, String uri) {
		MockHttpServletRequest request = new MockHttpServletRequest(metodo, uri);
		request.setRequestURI(uri);
		return request;
	}

	@Test
	void devePermitirRefreshComOrigemECabecalhoValidos() throws Exception {
		MockHttpServletRequest request = requisicao("POST", "/api/v1/auth/refresh");
		request.addHeader("Origin", ORIGEM);
		request.addHeader(AuthCsrfFilter.HEADER, "1");
		MockHttpServletResponse response = new MockHttpServletResponse();

		filter.doFilter(request, response, chain);

		verify(chain).doFilter(request, response);
		assertThat(response.getStatus()).isEqualTo(200);
	}

	@Test
	void deveRecusarSemCabecalhoCsrf() throws Exception {
		MockHttpServletRequest request = requisicao("POST", "/api/v1/auth/logout");
		request.addHeader("Origin", ORIGEM);
		MockHttpServletResponse response = new MockHttpServletResponse();

		filter.doFilter(request, response, chain);

		verify(chain, never()).doFilter(any(), any());
		assertThat(response.getStatus()).isEqualTo(403);
		assertThat(response.getContentAsString()).contains("CSRF_REJECTED");
		verify(metrics).authCsrfRejected();
	}

	@Test
	void deveRecusarOrigemAusenteOuForaDaAllowlist() throws Exception {
		for (String origem : new String[] {null, "https://evil.example", "null", "https://arqueatec.com.br.evil.example"}) {
			MockHttpServletRequest request = requisicao("POST", "/api/v1/auth/refresh");
			if (origem != null) {
				request.addHeader("Origin", origem);
			}
			request.addHeader(AuthCsrfFilter.HEADER, "1");
			MockHttpServletResponse response = new MockHttpServletResponse();

			filter.doFilter(request, response, chain);

			assertThat(response.getStatus()).as("origem %s", origem).isEqualTo(403);
		}
		verify(chain, never()).doFilter(any(), any());
	}

	@Test
	void deveRecusarCabecalhoComValorDiferente() throws Exception {
		MockHttpServletRequest request = requisicao("POST", "/api/v1/auth/refresh");
		request.addHeader("Origin", ORIGEM);
		request.addHeader(AuthCsrfFilter.HEADER, "true");
		MockHttpServletResponse response = new MockHttpServletResponse();

		filter.doFilter(request, response, chain);

		assertThat(response.getStatus()).isEqualTo(403);
	}

	@Test
	void deveCobrirCaminhoComPercentEncoding() throws Exception {
		MockHttpServletRequest request = requisicao("POST", "/api/v1/auth/%72efresh");
		request.setServletPath("/api/v1/auth/refresh");
		request.addHeader("Origin", ORIGEM);
		MockHttpServletResponse response = new MockHttpServletResponse();

		filter.doFilter(request, response, chain);

		verify(chain, never()).doFilter(any(), any());
		assertThat(response.getStatus()).isEqualTo(403);
	}

	@Test
	void naoDeveInterferirEmLoginNemEmOutrasRotas() throws Exception {
		for (String uri : new String[] {"/api/v1/auth/login", "/api/v1/admin/noticias", "/api/v1/public/contatos"}) {
			MockHttpServletRequest request = requisicao("POST", uri);
			MockHttpServletResponse response = new MockHttpServletResponse();

			filter.doFilter(request, response, chain);

			verify(chain).doFilter(request, response);
		}
	}
}
