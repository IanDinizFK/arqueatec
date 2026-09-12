package br.com.arqueatec.backend.security;

import br.com.arqueatec.backend.config.QueimadasProperties;
import br.com.arqueatec.backend.exception.QueimadasRateLimitException;
import jakarta.servlet.FilterChain;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.util.unit.DataSize;
import tools.jackson.databind.ObjectMapper;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.Period;
import java.time.ZoneId;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;

class QueimadasRateLimiterTest {

	private QueimadasProperties propertiesPadrao;
	private ObjectMapper objectMapper;
	private Clock clock;

	@BeforeEach
	void setUp() {
		propertiesPadrao = criarProperties(false);
		objectMapper = new ObjectMapper();
		clock = Clock.fixed(Instant.parse("2026-09-10T12:00:00Z"), ZoneId.of("UTC"));
	}

	@Test
	void devePermitirRequisicoesAteLimiteConfigurado() {
		QueimadasRateLimiter limiter = new QueimadasRateLimiter(propertiesPadrao, clock, objectMapper);
		String ip = "192.168.1.10";

		for (int i = 0; i < 120; i++) {
			limiter.consumir(ip);
		}

		assertThatThrownBy(() -> limiter.consumir(ip))
				.isInstanceOf(QueimadasRateLimitException.class)
				.hasMessageContaining("Limite de requisições excedido");
	}

	@Test
	void deveIgnorarXForwardedForQuandoNaoConfiavel() {
		QueimadasProperties propertiesSemConfianca = criarProperties(false);
		QueimadasRateLimiter limiter = new QueimadasRateLimiter(propertiesSemConfianca, clock, objectMapper);

		MockHttpServletRequest request = new MockHttpServletRequest();
		request.setRemoteAddr("10.0.0.1");
		request.addHeader("X-Forwarded-For", "203.0.113.195, 70.41.3.18");

		String ipResolvido = limiter.resolverIp(request);
		assertThat(ipResolvido).isEqualTo("10.0.0.1");
	}

	@Test
	void deveUsarXForwardedForQuandoConfiavel() {
		QueimadasProperties propertiesConfiavel = criarProperties(true);
		QueimadasRateLimiter limiter = new QueimadasRateLimiter(propertiesConfiavel, clock, objectMapper);

		MockHttpServletRequest request = new MockHttpServletRequest();
		request.setRemoteAddr("10.0.0.1");
		request.addHeader("X-Forwarded-For", "203.0.113.195, 70.41.3.18");

		String ipResolvido = limiter.resolverIp(request);
		assertThat(ipResolvido).isEqualTo("203.0.113.195");
	}

	@Test
	void deveRetornar429ComHeaderRetryAfterNoFiltroHttp() throws Exception {
		QueimadasRateLimiter limiter = new QueimadasRateLimiter(propertiesPadrao, clock, objectMapper);
		FilterChain filterChain = mock(FilterChain.class);

		// Consumir até o limite
		for (int i = 0; i < 120; i++) {
			limiter.consumir("192.168.1.50");
		}

		MockHttpServletRequest request = new MockHttpServletRequest("GET", "/api/v1/public/queimadas/painel");
		request.setRemoteAddr("192.168.1.50");
		MockHttpServletResponse response = new MockHttpServletResponse();

		limiter.doFilter(request, response, filterChain);

		assertThat(response.getStatus()).isEqualTo(429);
		assertThat(response.getHeader("Retry-After")).isNotNull();
		assertThat(response.getContentType()).contains("application/problem+json");
		assertThat(response.getContentAsString()).contains("RATE_LIMIT_EXCEEDED");

		verify(filterChain, times(0)).doFilter(request, response);
	}

	@Test
	void devePermitirPassagemQuandoAbaixoDoLimiteNoFiltroHttp() throws Exception {
		QueimadasRateLimiter limiter = new QueimadasRateLimiter(propertiesPadrao, clock, objectMapper);
		FilterChain filterChain = mock(FilterChain.class);

		MockHttpServletRequest request = new MockHttpServletRequest("GET", "/api/v1/public/queimadas/painel");
		request.setRemoteAddr("192.168.1.60");
		MockHttpServletResponse response = new MockHttpServletResponse();

		limiter.doFilter(request, response, filterChain);

		assertThat(response.getStatus()).isEqualTo(200);
		verify(filterChain, times(1)).doFilter(request, response);
	}

	private QueimadasProperties criarProperties(boolean trustForwardedFor) {
		return new QueimadasProperties(
				new QueimadasProperties.FonteProperties("https://queimadas.dgi.inpe.br/queimadas/dados-abertos",
						List.of("queimadas.dgi.inpe.br")),
				new QueimadasProperties.FonteProperties("https://plataforma.monitorfogo.mapbiomas.org/api/v1",
						List.of("plataforma.monitorfogo.mapbiomas.org")),
				new QueimadasProperties.SchedulerProperties("0 30 10 * * *", "America/Sao_Paulo"),
				new QueimadasProperties.HttpProperties(Duration.ofSeconds(5), Duration.ofSeconds(10), 3, Duration.ofMillis(100)),
				new QueimadasProperties.RetentionProperties(Period.ofMonths(24), 500),
				new QueimadasProperties.CacheProperties(Duration.ofHours(24), DataSize.ofMegabytes(64).toBytes()),
				new QueimadasProperties.LimitsProperties(2000, DataSize.ofKilobytes(500), DataSize.ofKilobytes(256), 14),
				new QueimadasProperties.RateLimitProperties(120, Duration.ofMinutes(1), trustForwardedFor)
		);
	}
}
