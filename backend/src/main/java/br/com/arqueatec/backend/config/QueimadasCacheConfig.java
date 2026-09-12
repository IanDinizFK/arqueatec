package br.com.arqueatec.backend.config;

import com.github.benmanes.caffeine.cache.Caffeine;
import org.springframework.cache.CacheManager;
import org.springframework.cache.annotation.EnableCaching;
import org.springframework.cache.caffeine.CaffeineCacheManager;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Primary;

import java.util.Objects;

/**
 * Configuração de cache em memória Caffeine para as consultas públicas de queimadas.
 * Aplica TTL de 24 horas e teto de peso conforme especificação técnica (AC-005, AC-006).
 */
@Configuration
@EnableCaching
public class QueimadasCacheConfig {

	public static final String CACHE_PAINEL = "queimadas_painel";
	public static final String CACHE_TERRITORIOS = "queimadas_territorios";
	public static final String CACHE_FOCOS = "queimadas_focos";

	private final QueimadasProperties properties;

	public QueimadasCacheConfig(QueimadasProperties properties) {
		this.properties = Objects.requireNonNull(properties, "properties");
	}

	@Bean
	@Primary
	public CacheManager queimadasCacheManager() {
		CaffeineCacheManager cacheManager = new CaffeineCacheManager(
				CACHE_PAINEL,
				CACHE_TERRITORIOS,
				CACHE_FOCOS
		);

		Caffeine<Object, Object> caffeineBuilder = Caffeine.newBuilder()
				.expireAfterWrite(properties.cache().ttl())
				.maximumWeight(properties.cache().maximumWeight())
				.weigher((key, value) -> 1024)
				.recordStats();

		cacheManager.setCaffeine(caffeineBuilder);
		return cacheManager;
	}
}
