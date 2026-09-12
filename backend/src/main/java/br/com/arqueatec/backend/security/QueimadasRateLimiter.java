package br.com.arqueatec.backend.security;

import br.com.arqueatec.backend.config.QueimadasProperties;
import br.com.arqueatec.backend.exception.QueimadasRateLimitException;
import br.com.arqueatec.backend.observability.CorrelationIdFilter;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.slf4j.MDC;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ProblemDetail;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import tools.jackson.databind.ObjectMapper;

import java.io.IOException;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Filtro e limitador de taxa de requisições por IP para a API pública de queimadas.
 * Protege contra sobrecarga e abuso (AC-007, AC-008), aplicando teto configurável de 120 req/min/IP.
 * Garante que cabeçalhos X-Forwarded-For não sejam confiados por padrão para evitar spoofing de IP.
 */
@Component
public class QueimadasRateLimiter extends OncePerRequestFilter {
	private static final Logger log = LoggerFactory.getLogger(QueimadasRateLimiter.class);
	public static final String PATH_PREFIX = "/api/v1/public/queimadas";

	private final QueimadasProperties properties;
	private final Clock clock;
	private final ObjectMapper objectMapper;
	private final Map<String, Deque<Instant>> requisicoesPorIp = new ConcurrentHashMap<>();

	@org.springframework.beans.factory.annotation.Autowired
	public QueimadasRateLimiter(
			ObjectProvider<QueimadasProperties> propertiesProvider,
			ObjectProvider<Clock> clockProvider,
			ObjectMapper objectMapper) {
		this(propertiesProvider != null && propertiesProvider.getIfAvailable() != null
				? propertiesProvider.getIfAvailable() : QueimadasProperties.padrao(),
				clockProvider != null && clockProvider.getIfAvailable() != null
						? clockProvider.getIfAvailable() : Clock.systemUTC(),
				objectMapper);
	}

	public QueimadasRateLimiter(
			QueimadasProperties properties,
			Clock clock,
			ObjectMapper objectMapper) {
		this.properties = Objects.requireNonNull(properties, "properties");
		this.clock = Objects.requireNonNull(clock, "clock");
		this.objectMapper = Objects.requireNonNull(objectMapper, "objectMapper");
	}

	@Override
	protected boolean shouldNotFilter(HttpServletRequest request) {
		String uri = request.getRequestURI();
		return uri == null || !uri.startsWith(PATH_PREFIX);
	}

	@Override
	protected void doFilterInternal(
			HttpServletRequest request,
			HttpServletResponse response,
			FilterChain filterChain) throws ServletException, IOException {

		String ip = resolverIp(request);
		try {
			consumir(ip);
			filterChain.doFilter(request, response);
		} catch (QueimadasRateLimitException e) {
			escreverRespostaRateLimit(request, response, e.getRetryAfterSeconds());
		}
	}

	/**
	 * Consome uma tentativa de requisição para o IP especificado.
	 *
	 * @param ip identificador ou IP do consumidor.
	 * @throws QueimadasRateLimitException caso o limite da janela seja excedido.
	 */
	public synchronized void consumir(String ip) {
		String chave = hashIp(ip);
		Instant agora = clock.instant();
		Duration janela = properties.rateLimit().window();
		Instant corte = agora.minus(janela);

		// Limpeza de registros antigos
		requisicoesPorIp.values().forEach(fila -> {
			while (!fila.isEmpty() && !fila.peekFirst().isAfter(corte)) {
				fila.removeFirst();
			}
		});
		requisicoesPorIp.entrySet().removeIf(entry -> entry.getValue().isEmpty());

		Deque<Instant> fila = requisicoesPorIp.computeIfAbsent(chave, k -> new ArrayDeque<>());
		int limite = properties.rateLimit().requestsPerMinute();

		if (fila.size() >= limite) {
			Instant maisAntiga = fila.peekFirst();
			long segundosRestantes = 60L;
			if (maisAntiga != null) {
				long decorrido = Duration.between(maisAntiga, agora).toSeconds();
				segundosRestantes = Math.max(1L, janela.toSeconds() - decorrido);
			}
			log.warn("Rate limit de queimadas excedido para IP hash={}, limite={}/min, retryAfter={}s",
					chave, limite, segundosRestantes);
			throw new QueimadasRateLimitException(
					"Limite de requisições excedido. Tente novamente mais tarde.",
					segundosRestantes
			);
		}

		fila.addLast(agora);
	}

	/**
	 * Resolve o endereço IP seguro do cliente.
	 * Se trustForwardedFor for falso, ignora completamente cabeçalhos de proxy reverso.
	 */
	public String resolverIp(HttpServletRequest request) {
		if (properties.rateLimit().trustForwardedFor()) {
			String xForwardedFor = request.getHeader("X-Forwarded-For");
			if (xForwardedFor != null && !xForwardedFor.isBlank()) {
				return xForwardedFor.split(",")[0].trim();
			}
		}
		return request.getRemoteAddr() != null ? request.getRemoteAddr() : "unknown";
	}

	/** Limpa o histórico de requisições (útil para testes unitários). */
	public synchronized void reset() {
		requisicoesPorIp.clear();
	}

	private void escreverRespostaRateLimit(
			HttpServletRequest request,
			HttpServletResponse response,
			long retryAfterSeconds) throws IOException {
		response.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
		response.setHeader("Retry-After", String.valueOf(retryAfterSeconds));
		response.setContentType(MediaType.APPLICATION_PROBLEM_JSON_VALUE);

		String correlationId = MDC.get(CorrelationIdFilter.HEADER_NAME);
		ProblemDetail detail = ProblemDetail.forStatusAndDetail(
				HttpStatus.TOO_MANY_REQUESTS,
				"Limite de requisições excedido. Tente novamente mais tarde."
		);
		detail.setType(URI.create("urn:arqueatec:problem:rate_limit_exceeded"));
		detail.setTitle("Limite de requisições excedido");
		detail.setProperty("code", "RATE_LIMIT_EXCEEDED");
		detail.setProperty("message", "Limite de requisições excedido. Tente novamente mais tarde.");
		detail.setProperty("timestamp", Instant.now());
		detail.setProperty("path", request.getRequestURI());
		detail.setProperty("correlationId", correlationId);
		detail.setProperty("fieldErrors", List.of());

		objectMapper.writeValue(response.getOutputStream(), detail);
	}

	private static String hashIp(String ip) {
		try {
			byte[] hash = MessageDigest.getInstance("SHA-256")
					.digest((ip == null ? "unknown" : ip).getBytes(StandardCharsets.UTF_8));
			return HexFormat.of().formatHex(hash);
		} catch (NoSuchAlgorithmException e) {
			throw new IllegalStateException("SHA-256 indisponível para cálculo de hash de IP", e);
		}
	}
}
