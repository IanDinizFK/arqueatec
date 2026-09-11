package br.com.arqueatec.backend.observability;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.MDC;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.UUID;
import java.util.regex.Pattern;

/** Garante um identificador seguro e consistente para cada requisição. */
@Component
public class CorrelationIdFilter extends OncePerRequestFilter {

	public static final String HEADER_NAME = "X-Correlation-Id";
	private static final Pattern UUID_PATTERN = Pattern.compile(
			"^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-5][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$");
	private final CorrelationContext correlationContext;

	public CorrelationIdFilter(CorrelationContext correlationContext) {
		this.correlationContext = correlationContext;
	}

	@Override
	protected void doFilterInternal(
			HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
			throws ServletException, IOException {
		String correlationId = validCorrelationId(request.getHeader(HEADER_NAME));
		String previousCorrelationId = MDC.get(HEADER_NAME);
		MDC.put(HEADER_NAME, correlationId);
		correlationContext.set(UUID.fromString(correlationId));
		response.setHeader(HEADER_NAME, correlationId);
		try {
			filterChain.doFilter(request, response);
		} finally {
			correlationContext.clear();
			if (previousCorrelationId == null) {
				MDC.remove(HEADER_NAME);
			} else {
				MDC.put(HEADER_NAME, previousCorrelationId);
			}
		}
	}

	private static String validCorrelationId(String candidate) {
		return candidate != null && UUID_PATTERN.matcher(candidate).matches()
				? UUID.fromString(candidate).toString()
				: UUID.randomUUID().toString();
	}
}
