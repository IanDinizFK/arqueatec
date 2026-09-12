package br.com.arqueatec.backend.service.queimadas;

import br.com.arqueatec.backend.config.QueimadasCacheConfig;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.cache.Cache;
import org.springframework.cache.CacheManager;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Objects;

/**
 * Componente responsável pela invalidação controlada dos caches de queimadas.
 * É acionado após a publicação com sucesso de um novo lote válido (AC-005, AC-006).
 * Falhas na coleta não invalidam os dados em cache úteis.
 */
@Service
public class QueimadasCacheInvalidator {
	private static final Logger log = LoggerFactory.getLogger(QueimadasCacheInvalidator.class);

	private static final List<String> CACHES_QUEIMADAS = List.of(
			QueimadasCacheConfig.CACHE_PAINEL,
			QueimadasCacheConfig.CACHE_TERRITORIOS,
			QueimadasCacheConfig.CACHE_FOCOS
	);

	private final CacheManager cacheManager;

	public QueimadasCacheInvalidator(CacheManager cacheManager) {
		this.cacheManager = Objects.requireNonNull(cacheManager, "cacheManager");
	}

	/**
	 * Invalida todos os caches da API pública de queimadas.
	 */
	public void invalidarTodos() {
		for (String nomeCache : CACHES_QUEIMADAS) {
			Cache cache = cacheManager.getCache(nomeCache);
			if (cache != null) {
				cache.clear();
				log.info("Cache {} invalidado com sucesso após nova publicação de lote", nomeCache);
			}
		}
	}

	/**
	 * Invalida especificamente o cache de painéis territoriais.
	 */
	public void invalidarPainel() {
		Cache cache = cacheManager.getCache(QueimadasCacheConfig.CACHE_PAINEL);
		if (cache != null) {
			cache.clear();
			log.info("Cache {} invalidado com sucesso", QueimadasCacheConfig.CACHE_PAINEL);
		}
	}

	/**
	 * Invalida especificamente o cache de agregações territoriais.
	 */
	public void invalidarTerritorios() {
		Cache cache = cacheManager.getCache(QueimadasCacheConfig.CACHE_TERRITORIOS);
		if (cache != null) {
			cache.clear();
			log.info("Cache {} invalidado com sucesso", QueimadasCacheConfig.CACHE_TERRITORIOS);
		}
	}

	/**
	 * Invalida especificamente o cache de focos espaciais GeoJSON.
	 */
	public void invalidarFocos() {
		Cache cache = cacheManager.getCache(QueimadasCacheConfig.CACHE_FOCOS);
		if (cache != null) {
			cache.clear();
			log.info("Cache {} invalidado com sucesso", QueimadasCacheConfig.CACHE_FOCOS);
		}
	}
}
