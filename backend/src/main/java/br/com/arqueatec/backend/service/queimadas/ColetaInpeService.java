package br.com.arqueatec.backend.service.queimadas;

import br.com.arqueatec.backend.config.QueimadasProperties;
import br.com.arqueatec.backend.domain.queimadas.FonteQueimada;
import br.com.arqueatec.backend.integration.queimadas.inpe.InpeArquivoTruncadoException;
import br.com.arqueatec.backend.integration.queimadas.inpe.InpeCsvParser;
import br.com.arqueatec.backend.integration.queimadas.inpe.InpeIndisponivelException;
import br.com.arqueatec.backend.integration.queimadas.inpe.InpeIntegrationException;
import br.com.arqueatec.backend.integration.queimadas.inpe.InpeQueimadasClient;
import br.com.arqueatec.backend.integration.queimadas.inpe.InpeSchemaInvalidoException;
import br.com.arqueatec.backend.integration.queimadas.inpe.InpeTimeoutException;
import br.com.arqueatec.backend.repository.queimadas.FonteQueimadaRepository;
import io.micrometer.core.instrument.Counter;
import io.micrometer.core.instrument.MeterRegistry;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.cache.Cache;
import org.springframework.cache.CacheManager;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Objects;

/** Orquestra o download, validação, deduplicação, publicação e agregação dos dados diários do INPE. */
@Service
public class ColetaInpeService {
	private static final Logger log = LoggerFactory.getLogger(ColetaInpeService.class);
	private static final String CODIGO_FONTE_INPE = "INPE";
	private static final List<String> CACHES_QUEIMADAS = List.of(
			"queimadas_painel",
			"queimadas_territorios",
			"queimadas_focos"
	);

	private final InpeQueimadasClient client;
	private final PublicacaoLoteQueimadaService publicacaoService;
	private final FonteQueimadaRepository fonteRepository;
	private final QueimadasProperties properties;
	private final CacheManager cacheManager;
	private final MeterRegistry meterRegistry;

	public ColetaInpeService(InpeQueimadasClient client,
			PublicacaoLoteQueimadaService publicacaoService,
			FonteQueimadaRepository fonteRepository,
			QueimadasProperties properties,
			ObjectProvider<CacheManager> cacheManagerProvider,
			ObjectProvider<MeterRegistry> meterRegistryProvider) {
		this.client = Objects.requireNonNull(client, "client");
		this.publicacaoService = Objects.requireNonNull(publicacaoService, "publicacaoService");
		this.fonteRepository = Objects.requireNonNull(fonteRepository, "fonteRepository");
		this.properties = Objects.requireNonNull(properties, "properties");
		this.cacheManager = cacheManagerProvider != null ? cacheManagerProvider.getIfAvailable() : null;
		this.meterRegistry = meterRegistryProvider != null ? meterRegistryProvider.getIfAvailable() : null;
	}

	/** Executa a coleta diária regular para a competência de ontem calculada no fuso configurado. */
	public ResultadoColetaQueimada executarColetaDiaria() {
		LocalDate competenciaOntem = LocalDate.now(properties.scheduler().zoneId()).minusDays(1);
		return executarColeta(competenciaOntem);
	}

	/**
	 * Executa a coleta para uma data de competência específica, aplicando política de tentativas
	 * com backoff e publicação transacional atômica.
	 */
	public ResultadoColetaQueimada executarColeta(LocalDate dataCompetencia) {
		Objects.requireNonNull(dataCompetencia, "dataCompetencia");
		Instant inicio = Instant.now();

		FonteQueimada fonte = fonteRepository.findByCodigo(CODIGO_FONTE_INPE)
				.orElseThrow(() -> new IllegalStateException("Fonte de queimadas '" + CODIGO_FONTE_INPE + "' não encontrada no banco"));

		if (!fonte.isAtiva()) {
			log.warn("Coleta abortada: fonte {} está inativa no sistema", CODIGO_FONTE_INPE);
			return ResultadoColetaQueimada.rejeitado(null, CODIGO_FONTE_INPE, dataCompetencia,
					0, 0, "FONTE_INATIVA", "Fonte INPE desativada nas configurações");
		}

		int maxTentativas = properties.http().maxAttempts();
		long backoffMillis = properties.http().retryBackoff().toMillis();

		for (int tentativa = 1; tentativa <= maxTentativas; tentativa++) {
			try {
				log.info("Iniciando tentativa {}/{} de coleta do INPE para data={}",
						tentativa, maxTentativas, dataCompetencia);

				InpeCsvParser.ResultadoParse resultadoParse = client.baixarEProcessar(dataCompetencia);

				ResultadoColetaQueimada resultado = publicacaoService.publicarLoteFocos(
						fonte,
						dataCompetencia,
						"csv-v1",
						resultadoParse.hashConteudoSha256(),
						resultadoParse.focos(),
						inicio,
						null
				);

				if (resultado.publicado()) {
					invalidarCaches();
					registrarMetrica("sucesso", "none");
				} else {
					registrarMetrica("ignorado_idempotente", "hash_ja_processado");
				}

				return resultado;

			} catch (InpeIntegrationException e) {
				log.warn("Falha na tentativa {}/{} para data={}: [{}] {}",
						tentativa, maxTentativas, dataCompetencia, e.getClass().getSimpleName(), e.getMessage());

				if (tentativa == maxTentativas) {
					String codigoErro = classificarErro(e);
					String resumo = truncarTexto(e.getMessage(), 490);
					ResultadoColetaQueimada falha = publicacaoService.registrarFalhaColeta(
							fonte,
							dataCompetencia,
							"csv-v1",
							codigoErro,
							resumo,
							inicio,
							null
					);
					registrarMetrica("falha", codigoErro);
					return falha;
				}

				aplicarBackoff(backoffMillis);

			} catch (Exception e) {
				log.error("Erro inesperado durante processamento da coleta do INPE: {}", e.getMessage());
				String resumo = truncarTexto("Erro inesperado: " + e.getMessage(), 490);
				ResultadoColetaQueimada falha = publicacaoService.registrarFalhaColeta(
						fonte,
						dataCompetencia,
						"csv-v1",
						"ERRO_INTERNO",
						resumo,
						inicio,
						null
				);
				registrarMetrica("falha", "ERRO_INTERNO");
				return falha;
			}
		}

		throw new IllegalStateException("Fluxo de tentativas do INPE encerrado inesperadamente");
	}

	private void invalidarCaches() {
		if (cacheManager == null) {
			return;
		}
		for (String cacheName : CACHES_QUEIMADAS) {
			Cache cache = cacheManager.getCache(cacheName);
			if (cache != null) {
				cache.clear();
				log.debug("Cache {} invalidado após nova publicação do INPE", cacheName);
			}
		}
	}

	private void registrarMetrica(String resultado, String motivo) {
		if (meterRegistry == null) {
			return;
		}
		try {
			Counter.builder("arqueatec.queimadas.coletas")
					.tag("fonte", CODIGO_FONTE_INPE)
					.tag("resultado", resultado)
					.tag("motivo", motivo)
					.register(meterRegistry)
					.increment();
		} catch (Exception e) {
			log.debug("Falha ao registrar métrica Micrometer: {}", e.getMessage());
		}
	}

	private String classificarErro(InpeIntegrationException e) {
		if (e instanceof InpeTimeoutException) {
			return "TIMEOUT";
		}
		if (e instanceof InpeIndisponivelException) {
			return "INDISPONIVEL";
		}
		if (e instanceof InpeSchemaInvalidoException) {
			return "SCHEMA_INVALIDO";
		}
		if (e instanceof InpeArquivoTruncadoException) {
			return "ARQUIVO_TRUNCADO";
		}
		return "FALHA_INTEGRACAO";
	}

	private void aplicarBackoff(long millis) {
		if (millis <= 0) {
			return;
		}
		try {
			Thread.sleep(millis);
		} catch (InterruptedException e) {
			Thread.currentThread().interrupt();
			log.warn("Backoff interrompido");
		}
	}

	private String truncarTexto(String texto, int max) {
		if (texto == null) {
			return "";
		}
		return texto.length() <= max ? texto : texto.substring(0, max);
	}
}
