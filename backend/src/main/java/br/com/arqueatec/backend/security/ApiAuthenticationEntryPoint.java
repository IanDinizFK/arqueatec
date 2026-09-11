package br.com.arqueatec.backend.security;

import br.com.arqueatec.backend.observability.CorrelationIdFilter;
import tools.jackson.databind.ObjectMapper;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.MDC;
import org.springframework.http.MediaType;
import org.springframework.http.HttpStatusCode;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.net.URI;
import java.time.Instant;
import java.util.List;

/** Handler de autenticação que mantém o contrato de erro sem detalhes sensíveis. */
@Component
public class ApiAuthenticationEntryPoint implements AuthenticationEntryPoint {

	private final ObjectMapper objectMapper;

	public ApiAuthenticationEntryPoint(ObjectMapper objectMapper) {
		this.objectMapper = objectMapper;
	}

	@Override
	public void commence(HttpServletRequest request, HttpServletResponse response,
			AuthenticationException exception) throws IOException, ServletException {
		writeProblem(request, response, "AUTHENTICATION_REQUIRED", "Autenticação necessária.", 401,
				"Autenticação necessária");
	}

	static void writeProblem(HttpServletRequest request, HttpServletResponse response, String code,
			String message, int status, String title, ObjectMapper objectMapper) throws IOException {
		String correlationId = MDC.get(CorrelationIdFilter.HEADER_NAME);
		var detail = org.springframework.http.ProblemDetail.forStatusAndDetail(HttpStatusCode.valueOf(status), message);
		detail.setType(URI.create("urn:arqueatec:problem:" + code.toLowerCase(java.util.Locale.ROOT)));
		detail.setTitle(title);
		detail.setProperty("code", code);
		detail.setProperty("message", message);
		detail.setProperty("timestamp", Instant.now());
		detail.setProperty("path", request.getRequestURI());
		detail.setProperty("correlationId", correlationId);
		detail.setProperty("fieldErrors", List.of());
		response.setStatus(status);
		response.setContentType(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
		objectMapper.writeValue(response.getOutputStream(), detail);
	}

	private void writeProblem(HttpServletRequest request, HttpServletResponse response, String code,
			String message, int status, String title) throws IOException {
		writeProblem(request, response, code, message, status, title, objectMapper);
	}
}
