package br.com.arqueatec.backend.config;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;

import static org.assertj.core.api.Assertions.assertThat;

class QueimadasPropertiesTest {

	private final ApplicationContextRunner contextRunner = new ApplicationContextRunner()
			.withUserConfiguration(QueimadasPropertiesConfig.class);

	@Test
	void deveVincularDefaultsTipadosDeFontesJobsTimeoutsRetencaoCacheELimites() {
		contextRunner.withPropertyValues(
				"arqueatec.queimadas.inpe.base-url=https://dataserver-coids.inpe.br/queimadas/",
				"arqueatec.queimadas.inpe.allowed-hosts[0]=dataserver-coids.inpe.br",
				"arqueatec.queimadas.mapbiomas.base-url=https://plataforma.monitorfogo.mapbiomas.org/api",
				"arqueatec.queimadas.mapbiomas.allowed-hosts[0]=plataforma.monitorfogo.mapbiomas.org",
				"arqueatec.queimadas.scheduler.cron=0 30 10 * * *",
				"arqueatec.queimadas.scheduler.timezone=America/Sao_Paulo",
				"arqueatec.queimadas.http.connect-timeout=10s",
				"arqueatec.queimadas.http.read-timeout=60s",
				"arqueatec.queimadas.http.max-attempts=3",
				"arqueatec.queimadas.http.retry-backoff=1s",
				"arqueatec.queimadas.retention.focos=P24M",
				"arqueatec.queimadas.retention.batch-size=1000",
				"arqueatec.queimadas.cache.ttl=24h",
				"arqueatec.queimadas.cache.maximum-weight=10485760",
				"arqueatec.queimadas.limits.max-points=2000",
				"arqueatec.queimadas.limits.max-json-size=1MB",
				"arqueatec.queimadas.limits.max-mvt-size=256KB",
				"arqueatec.queimadas.limits.max-zoom=14",
				"arqueatec.queimadas.rate-limit.requests-per-minute=120",
				"arqueatec.queimadas.rate-limit.window=1m",
				"arqueatec.queimadas.rate-limit.trust-forwarded-for=false")
			.run(context -> {
				assertThat(context).hasSingleBean(QueimadasProperties.class);
				QueimadasProperties properties = context.getBean(QueimadasProperties.class);
				assertThat(properties.inpe().baseUrl()).startsWith("https://");
				assertThat(properties.scheduler().zoneId().getId()).isEqualTo("America/Sao_Paulo");
				assertThat(properties.http().connectTimeout().toSeconds()).isEqualTo(10);
				assertThat(properties.http().readTimeout().toSeconds()).isEqualTo(60);
				assertThat(properties.retention().focos().toTotalMonths()).isEqualTo(24);
				assertThat(properties.cache().ttl().toHours()).isEqualTo(24);
				assertThat(properties.limits().maxJsonBytes()).isEqualTo(1_048_576);
				assertThat(properties.limits().maxMvtBytes()).isEqualTo(262_144);
				assertThat(properties.rateLimit().requestsPerMinute()).isEqualTo(120);
				assertThat(properties.rateLimit().trustForwardedFor()).isFalse();
			});
	}

	@Test
	void deveRejeitarUrlForaDaAllowlistOuForaDeHttps() {
		contextRunner.withPropertyValues(
				"arqueatec.queimadas.inpe.base-url=http://dataserver-coids.inpe.br/",
				"arqueatec.queimadas.inpe.allowed-hosts[0]=dataserver-coids.inpe.br",
				"arqueatec.queimadas.mapbiomas.base-url=https://plataforma.monitorfogo.mapbiomas.org/api",
				"arqueatec.queimadas.mapbiomas.allowed-hosts[0]=plataforma.monitorfogo.mapbiomas.org",
				"arqueatec.queimadas.scheduler.cron=0 30 10 * * *",
				"arqueatec.queimadas.scheduler.timezone=America/Sao_Paulo",
				"arqueatec.queimadas.http.connect-timeout=10s",
				"arqueatec.queimadas.http.read-timeout=60s",
				"arqueatec.queimadas.http.max-attempts=3",
				"arqueatec.queimadas.http.retry-backoff=1s",
				"arqueatec.queimadas.retention.focos=P24M",
				"arqueatec.queimadas.retention.batch-size=1000",
				"arqueatec.queimadas.cache.ttl=24h",
				"arqueatec.queimadas.cache.maximum-weight=10485760",
				"arqueatec.queimadas.limits.max-points=2000",
				"arqueatec.queimadas.limits.max-json-size=1MB",
				"arqueatec.queimadas.limits.max-mvt-size=256KB",
				"arqueatec.queimadas.limits.max-zoom=14",
				"arqueatec.queimadas.rate-limit.requests-per-minute=120",
				"arqueatec.queimadas.rate-limit.window=1m",
				"arqueatec.queimadas.rate-limit.trust-forwarded-for=false")
			.run(context -> assertThat(context).hasFailed());
	}
}
