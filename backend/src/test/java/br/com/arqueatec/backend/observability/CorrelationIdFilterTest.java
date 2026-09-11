package br.com.arqueatec.backend.observability;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

class CorrelationIdFilterTest {

	private final CorrelationIdFilter filter = new CorrelationIdFilter(new CorrelationContext());

	@Test
	void devePreservarUuidValido() throws Exception {
		String expected = "4f7c0d1a-7d0c-4e6f-8b32-8aa3bfef1b33";
		MockHttpServletResponse response = filter(expected);

		assertThat(response.getHeader(CorrelationIdFilter.HEADER_NAME)).isEqualTo(expected);
	}

	@Test
	void deveGerarUuidQuandoHeaderNaoForValido() throws Exception {
		MockHttpServletResponse response = filter("id-forjado");

		assertThat(response.getHeader(CorrelationIdFilter.HEADER_NAME)).isNotEqualTo("id-forjado");
		assertThat(UUID.fromString(response.getHeader(CorrelationIdFilter.HEADER_NAME))).isNotNull();
	}

	private MockHttpServletResponse filter(String correlationId) throws Exception {
		MockHttpServletRequest request = new MockHttpServletRequest();
		request.addHeader(CorrelationIdFilter.HEADER_NAME, correlationId);
		MockHttpServletResponse response = new MockHttpServletResponse();
		filter.doFilter(request, response, new MockFilterChain());
		return response;
	}
}
