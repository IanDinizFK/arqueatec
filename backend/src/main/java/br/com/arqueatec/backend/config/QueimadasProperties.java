package br.com.arqueatec.backend.config;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.scheduling.support.CronExpression;
import org.springframework.util.unit.DataSize;
import org.springframework.validation.annotation.Validated;

import java.net.URI;
import java.time.Duration;
import java.time.Period;
import java.time.ZoneId;
import java.util.List;
import java.util.Locale;
import java.util.Objects;

/** Configuração tipada e segura das fontes, jobs e limites do QueimadasR. */
@Validated
@ConfigurationProperties(prefix = "arqueatec.queimadas")
public record QueimadasProperties(
		@Valid @NotNull FonteProperties inpe,
		@Valid @NotNull FonteProperties mapbiomas,
		@Valid @NotNull SchedulerProperties scheduler,
		@Valid @NotNull HttpProperties http,
		@Valid @NotNull RetentionProperties retention,
		@Valid @NotNull CacheProperties cache,
		@Valid @NotNull LimitsProperties limits,
		@Valid @NotNull RateLimitProperties rateLimit) {

	public QueimadasProperties {
		if (inpe == null) inpe = new FonteProperties("https://dataserver-coids.inpe.br/queimadas", List.of("dataserver-coids.inpe.br"));
		if (mapbiomas == null) mapbiomas = new FonteProperties("https://brasil.mapbiomas.org", List.of("brasil.mapbiomas.org"));
		if (scheduler == null) scheduler = new SchedulerProperties("0 30 10 * * *", "America/Sao_Paulo");
		if (http == null) http = new HttpProperties(Duration.ofSeconds(10), Duration.ofSeconds(30), 3, Duration.ofSeconds(5));
		if (retention == null) retention = new RetentionProperties(Period.ofMonths(24), 500);
		if (cache == null) cache = new CacheProperties(Duration.ofHours(24), DataSize.ofMegabytes(64).toBytes());
		if (limits == null) limits = new LimitsProperties(2000, DataSize.ofMegabytes(1), DataSize.ofKilobytes(256), 14);
		if (rateLimit == null) rateLimit = new RateLimitProperties(120, Duration.ofMinutes(1), false);

		Objects.requireNonNull(inpe, "inpe");
		Objects.requireNonNull(mapbiomas, "mapbiomas");
		Objects.requireNonNull(scheduler, "scheduler");
		Objects.requireNonNull(http, "http");
		Objects.requireNonNull(retention, "retention");
		Objects.requireNonNull(cache, "cache");
		Objects.requireNonNull(limits, "limits");
		Objects.requireNonNull(rateLimit, "rateLimit");
	}

	public static QueimadasProperties padrao() {
		return new QueimadasProperties(
				new FonteProperties("https://dataserver-coids.inpe.br/queimadas", List.of("dataserver-coids.inpe.br")),
				new FonteProperties("https://brasil.mapbiomas.org", List.of("brasil.mapbiomas.org")),
				new SchedulerProperties("0 30 10 * * *", "America/Sao_Paulo"),
				new HttpProperties(Duration.ofSeconds(10), Duration.ofSeconds(30), 3, Duration.ofSeconds(5)),
				new RetentionProperties(Period.ofMonths(24), 500),
				new CacheProperties(Duration.ofHours(24), DataSize.ofMegabytes(64).toBytes()),
				new LimitsProperties(2000, DataSize.ofMegabytes(1), DataSize.ofKilobytes(256), 14),
				new RateLimitProperties(120, Duration.ofMinutes(1), false)
		);
	}

	/** Endpoint HTTPS cujo host deve estar explicitamente allowlisted. */
	public record FonteProperties(
			@NotBlank String baseUrl,
			@NotEmpty List<@NotBlank String> allowedHosts) {

		public FonteProperties {
			baseUrl = normalizeUrl(baseUrl);
			allowedHosts = normalizeHosts(allowedHosts);

			URI endpoint = URI.create(baseUrl);
			String endpointHost = endpoint.getHost().toLowerCase(Locale.ROOT);
			if (!allowedHosts.contains(endpointHost)) {
				throw new IllegalArgumentException("baseUrl deve apontar para um host allowlisted");
			}
		}

		private static String normalizeUrl(String value) {
			if (value == null || value.isBlank()) {
				throw new IllegalArgumentException("baseUrl é obrigatório");
			}
			String normalized = value.trim();
			URI endpoint;
			try {
				endpoint = URI.create(normalized);
			} catch (IllegalArgumentException exception) {
				throw new IllegalArgumentException("baseUrl inválida", exception);
			}
			if (!"https".equalsIgnoreCase(endpoint.getScheme()) || endpoint.getHost() == null
					|| endpoint.getUserInfo() != null || endpoint.getQuery() != null
					|| endpoint.getFragment() != null) {
				throw new IllegalArgumentException("baseUrl deve ser HTTPS sem credenciais ou query");
			}
			return endpoint.toString();
		}

		private static List<String> normalizeHosts(List<String> values) {
			if (values == null || values.isEmpty()) {
				throw new IllegalArgumentException("allowedHosts não pode ser vazio");
			}
			return values.stream().map(value -> {
				if (value == null || value.isBlank()) {
					throw new IllegalArgumentException("allowedHosts não pode conter valor vazio");
				}
				return value.trim().toLowerCase(Locale.ROOT);
			}).distinct().toList();
		}
	}

	/** Janela diária da coleta; a execução usa o fuso informado, mas persiste UTC. */
	public record SchedulerProperties(@NotBlank String cron, @NotBlank String timezone) {

		public SchedulerProperties {
			if (cron == null || cron.isBlank()) {
				throw new IllegalArgumentException("cron é obrigatório");
			}
			try {
				CronExpression.parse(cron.trim());
			} catch (IllegalArgumentException exception) {
				throw new IllegalArgumentException("cron inválido", exception);
			}
			cron = cron.trim();

			if (timezone == null || timezone.isBlank()) {
				throw new IllegalArgumentException("timezone é obrigatório");
			}
			try {
				ZoneId.of(timezone.trim());
			} catch (RuntimeException exception) {
				throw new IllegalArgumentException("timezone inválido", exception);
			}
			timezone = timezone.trim();
		}

		public ZoneId zoneId() {
			return ZoneId.of(timezone);
		}
	}

	/** Timeouts e tentativas usados somente por jobs, nunca durante uma requisição pública. */
	public record HttpProperties(
			@NotNull Duration connectTimeout,
			@NotNull Duration readTimeout,
			int maxAttempts,
			@NotNull Duration retryBackoff) {

		public HttpProperties {
			Objects.requireNonNull(connectTimeout, "connectTimeout");
			Objects.requireNonNull(readTimeout, "readTimeout");
			Objects.requireNonNull(retryBackoff, "retryBackoff");
			if (connectTimeout.isZero() || connectTimeout.isNegative()
					|| connectTimeout.compareTo(Duration.ofMinutes(1)) > 0) {
				throw new IllegalArgumentException("connectTimeout deve estar entre 1 ms e 1 min");
			}
			if (readTimeout.isZero() || readTimeout.isNegative()
					|| readTimeout.compareTo(Duration.ofMinutes(5)) > 0) {
				throw new IllegalArgumentException("readTimeout deve estar entre 1 ms e 5 min");
			}
			if (maxAttempts < 1 || maxAttempts > 3) {
				throw new IllegalArgumentException("maxAttempts deve estar entre 1 e 3");
			}
			if (retryBackoff.isZero() || retryBackoff.isNegative()
					|| retryBackoff.compareTo(Duration.ofMinutes(1)) > 0) {
				throw new IllegalArgumentException("retryBackoff deve estar entre 1 ms e 1 min");
			}
		}
	}

	/** Retenção mínima dos focos e tamanho das exclusões em lote. */
	public record RetentionProperties(@NotNull Period focos, int batchSize) {

		public RetentionProperties {
			Objects.requireNonNull(focos, "focos");
			if (focos.isNegative() || focos.getDays() != 0 || focos.toTotalMonths() < 24) {
				throw new IllegalArgumentException("retenção de focos deve ser de no mínimo 24 meses");
			}
			if (batchSize < 1 || batchSize > 10_000) {
				throw new IllegalArgumentException("batchSize deve estar entre 1 e 10000");
			}
		}

		public Period focoPeriod() {
			return focos;
		}
	}

	/** Cache local com TTL limitado a 24 horas e orçamento inicial conservador. */
	public record CacheProperties(@NotNull Duration ttl, long maximumWeight) {

		public CacheProperties {
			Objects.requireNonNull(ttl, "ttl");
			if (!Duration.ofHours(24).equals(ttl)) {
				throw new IllegalArgumentException("ttl do cache deve ser exatamente PT24H");
			}
			if (maximumWeight < 1 || maximumWeight > DataSize.ofMegabytes(256).toBytes()) {
				throw new IllegalArgumentException("maximumWeight deve estar entre 1 B e 256 MB");
			}
		}
	}

	/** Limites de payload e de recorte impostos antes da serialização pública. */
	public record LimitsProperties(
			int maxPoints,
			@NotNull DataSize maxJsonSize,
			@NotNull DataSize maxMvtSize,
			int maxZoom) {

		public LimitsProperties {
			Objects.requireNonNull(maxJsonSize, "maxJsonSize");
			Objects.requireNonNull(maxMvtSize, "maxMvtSize");
			if (maxPoints < 1 || maxPoints > 2_000) {
				throw new IllegalArgumentException("maxPoints deve estar entre 1 e 2000");
			}
			if (maxJsonSize.toBytes() < 1 || maxJsonSize.toBytes() > DataSize.ofMegabytes(1).toBytes()) {
				throw new IllegalArgumentException("maxJsonSize não pode exceder 1 MiB");
			}
			if (maxMvtSize.toBytes() < 1 || maxMvtSize.toBytes() > DataSize.ofKilobytes(256).toBytes()) {
				throw new IllegalArgumentException("maxMvtSize não pode exceder 256 KiB");
			}
			if (maxZoom < 0 || maxZoom > 14) {
				throw new IllegalArgumentException("maxZoom deve estar entre 0 e 14");
			}
		}

		public long maxJsonBytes() {
			return maxJsonSize.toBytes();
		}

		public long maxMvtBytes() {
			return maxMvtSize.toBytes();
		}
	}

	/** Rate limit por IP; cabeçalhos encaminhados não são confiáveis por padrão. */
	public record RateLimitProperties(int requestsPerMinute, @NotNull Duration window,
			boolean trustForwardedFor) {

		public RateLimitProperties {
			Objects.requireNonNull(window, "window");
			if (requestsPerMinute < 1 || requestsPerMinute > 120) {
				throw new IllegalArgumentException("requestsPerMinute deve estar entre 1 e 120");
			}
			if (!Duration.ofMinutes(1).equals(window)) {
				throw new IllegalArgumentException("window do rate limit deve ser exatamente PT1M");
			}
		}
	}
}
