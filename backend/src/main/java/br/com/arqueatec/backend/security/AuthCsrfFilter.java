package br.com.arqueatec.backend.security;

import br.com.arqueatec.backend.observability.OperationalMetrics;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpMethod;
import org.springframework.security.web.servlet.util.matcher.PathPatternRequestMatcher;
import org.springframework.security.web.util.matcher.OrRequestMatcher;
import org.springframework.security.web.util.matcher.RequestMatcher;
import org.springframework.web.filter.OncePerRequestFilter;
import tools.jackson.databind.ObjectMapper;

import java.io.IOException;
import java.util.List;
import java.util.Set;

/**
 * Defesa CSRF dos endpoints que leem o cookie de refresh (spec 025, D2 / AC-025-008).
 *
 * <p>Exige, além do {@code SameSite=Strict} do cookie, que a requisição traga um {@code Origin}
 * da allowlist CORS e o cabeçalho customizado {@code X-Arqueatec-Csrf: 1}. Um cabeçalho
 * customizado força preflight CORS, inviável para formulários de outras origens
 * (OWASP CSRF Prevention Cheat Sheet, "Custom Request Headers").</p>
 */
public class AuthCsrfFilter extends OncePerRequestFilter {

	public static final String HEADER = "X-Arqueatec-Csrf";
	/** Mesmo matcher das regras de autorização: caminhos com percent-encoding também são cobertos. */
	private static final RequestMatcher ALVO = new OrRequestMatcher(
			PathPatternRequestMatcher.withDefaults().matcher(HttpMethod.POST, "/api/v1/auth/refresh"),
			PathPatternRequestMatcher.withDefaults().matcher(HttpMethod.POST, "/api/v1/auth/logout"));
	private static final Logger LOG = LoggerFactory.getLogger(AuthCsrfFilter.class);

	private final Set<String> origensPermitidas;
	private final ObjectMapper objectMapper;
	private final OperationalMetrics metrics;

	public AuthCsrfFilter(List<String> origensPermitidas, ObjectMapper objectMapper, OperationalMetrics metrics) {
		this.origensPermitidas = Set.copyOf(origensPermitidas);
		this.objectMapper = objectMapper;
		this.metrics = metrics;
	}

	@Override
	protected boolean shouldNotFilter(HttpServletRequest request) {
		return !ALVO.matches(request);
	}

	@Override
	protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
			throws ServletException, IOException {
		String origin = request.getHeader("Origin");
		boolean origemValida = origin != null && origensPermitidas.contains(origin);
		boolean cabecalhoValido = "1".equals(request.getHeader(HEADER));
		if (!origemValida || !cabecalhoValido) {
			metrics.authCsrfRejected();
			LOG.warn("Requisição de sessão recusada pela proteção CSRF: origemValida={} cabecalhoValido={}",
					origemValida, cabecalhoValido);
			ApiAuthenticationEntryPoint.writeProblem(request, response, "CSRF_REJECTED",
					"Requisição recusada pela proteção de sessão.", 403, "Acesso negado", objectMapper);
			return;
		}
		chain.doFilter(request, response);
	}
}
