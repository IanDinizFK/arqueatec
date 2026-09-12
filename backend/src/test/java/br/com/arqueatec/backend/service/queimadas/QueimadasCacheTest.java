package br.com.arqueatec.backend.service.queimadas;

import br.com.arqueatec.backend.config.QueimadasCacheConfig;
import br.com.arqueatec.backend.config.QueimadasProperties;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.cache.Cache;
import org.springframework.cache.CacheManager;
import org.springframework.util.unit.DataSize;

import java.time.Duration;
import java.time.Period;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class QueimadasCacheTest {

	private QueimadasProperties properties;
	private CacheManager cacheManager;
	private QueimadasCacheInvalidator invalidator;

	@BeforeEach
	void setUp() {
		properties = new QueimadasProperties(
				new QueimadasProperties.FonteProperties("https://queimadas.dgi.inpe.br/queimadas/dados-abertos",
						List.of("queimadas.dgi.inpe.br")),
				new QueimadasProperties.FonteProperties("https://plataforma.monitorfogo.mapbiomas.org/api/v1",
						List.of("plataforma.monitorfogo.mapbiomas.org")),
				new QueimadasProperties.SchedulerProperties("0 30 10 * * *", "America/Sao_Paulo"),
				new QueimadasProperties.HttpProperties(Duration.ofSeconds(5), Duration.ofSeconds(10), 3, Duration.ofMillis(100)),
				new QueimadasProperties.RetentionProperties(Period.ofMonths(24), 500),
				new QueimadasProperties.CacheProperties(Duration.ofHours(24), DataSize.ofMegabytes(64).toBytes()),
				new QueimadasProperties.LimitsProperties(2000, DataSize.ofKilobytes(500), DataSize.ofKilobytes(256), 14),
				new QueimadasProperties.RateLimitProperties(120, Duration.ofMinutes(1), false)
		);

		QueimadasCacheConfig config = new QueimadasCacheConfig(properties);
		cacheManager = config.queimadasCacheManager();
		invalidator = new QueimadasCacheInvalidator(cacheManager);
	}

	@Test
	void deveInicializarCachesEspecificados() {
		assertThat(cacheManager.getCacheNames()).containsExactlyInAnyOrder(
				QueimadasCacheConfig.CACHE_PAINEL,
				QueimadasCacheConfig.CACHE_TERRITORIOS,
				QueimadasCacheConfig.CACHE_FOCOS
		);
	}

	@Test
	void deveArmazenarERecuperarDadosEmCache() {
		Cache painelCache = cacheManager.getCache(QueimadasCacheConfig.CACHE_PAINEL);
		assertThat(painelCache).isNotNull();

		painelCache.put("painel:ESTADO:25:30", "valor-teste-painel");
		assertThat(painelCache.get("painel:ESTADO:25:30", String.class)).isEqualTo("valor-teste-painel");
	}

	@Test
	void deveInvalidarTodosOsCachesAoAcionarInvalidarTodos() {
		Cache painelCache = cacheManager.getCache(QueimadasCacheConfig.CACHE_PAINEL);
		Cache territoriosCache = cacheManager.getCache(QueimadasCacheConfig.CACHE_TERRITORIOS);
		Cache focosCache = cacheManager.getCache(QueimadasCacheConfig.CACHE_FOCOS);

		painelCache.put("k1", "v1");
		territoriosCache.put("k2", "v2");
		focosCache.put("k3", "v3");

		invalidator.invalidarTodos();

		assertThat(painelCache.get("k1")).isNull();
		assertThat(territoriosCache.get("k2")).isNull();
		assertThat(focosCache.get("k3")).isNull();
	}

	@Test
	void deveInvalidarApenasCacheEspecifico() {
		Cache painelCache = cacheManager.getCache(QueimadasCacheConfig.CACHE_PAINEL);
		Cache territoriosCache = cacheManager.getCache(QueimadasCacheConfig.CACHE_TERRITORIOS);

		painelCache.put("k1", "v1");
		territoriosCache.put("k2", "v2");

		invalidator.invalidarPainel();

		assertThat(painelCache.get("k1")).isNull();
		assertThat(territoriosCache.get("k2", String.class)).isEqualTo("v2");
	}
}
