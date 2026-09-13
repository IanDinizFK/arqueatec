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
import java.time.YearMonth;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.Comparator;
import java.util.HashSet;
import java.util.HexFormat;
import java.util.List;
import java.util.Objects;
import java.util.Set;

/** Orquestra o download, validação, deduplicação, publicação e agregação dos dados diários e mensais do INPE. */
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

	/** Resultado granular que funciona como checkpoint persistente por competência diária. */
	public record ResultadoColetaMensal(
			YearMonth mes,
			Set<LocalDate> diasPublicados,
			Set<LocalDate> diasComFalha,
			long recebidos,
			long aceitos
	) {
		public ResultadoColetaMensal {
			diasPublicados = Set.copyOf(diasPublicados);
			diasComFalha = Set.copyOf(diasComFalha);
		}
	}

	/** Processa todas as competências do mês; mantido como atalho operacional. */
	public ResultadoColetaMensal executarColetaMensal(YearMonth mes) {
		Set<LocalDate> dias = new HashSet<>();
		for (LocalDate data = mes.atDay(1); !data.isAfter(mes.atEndOfMonth()); data = data.plusDays(1)) {
			dias.add(data);
		}
		return executarColetaMensal(mes, dias);
	}

	/**
	 * Baixa o artefato mensal uma vez, particiona-o em disco e publica cada dia em
	 * transação própria. Dias já concluídos são omitidos pelo chamador e sobrevivem
	 * a reinícios do processo.
	 */
	public ResultadoColetaMensal executarColetaMensal(YearMonth mes, Set<LocalDate> diasPendentes) {
		Objects.requireNonNull(mes, "mes");
		Objects.requireNonNull(diasPendentes, "diasPendentes");
		Set<LocalDate> pendentes = normalizarDiasPendentes(mes, diasPendentes);
		if (pendentes.isEmpty()) {
			return new ResultadoColetaMensal(mes, Set.of(), Set.of(), 0, 0);
		}

		FonteQueimada fonte = fonteRepository.findByCodigo(CODIGO_FONTE_INPE)
				.orElseThrow(() -> new IllegalStateException(
						"Fonte de queimadas '" + CODIGO_FONTE_INPE + "' não encontrada no banco"));
		if (!fonte.isAtiva()) {
			log.warn("Coleta mensal abortada: fonte {} está inativa", CODIGO_FONTE_INPE);
			return new ResultadoColetaMensal(mes, Set.of(), pendentes, 0, 0);
		}

		Path diretorioTemporario = null;
		try {
			diretorioTemporario = Files.createTempDirectory("arqueatec-inpe-" + mes + "-");
			InpeCsvParser.ParticionamentoMensal particoes = baixarParticoesComRetry(mes,
					diretorioTemporario, fonte);
			if (particoes == null) {
				return new ResultadoColetaMensal(mes, Set.of(), pendentes, 0, 0);
			}
			return publicarParticoesDiarias(mes, pendentes, particoes, fonte);
		} catch (java.io.IOException e) {
			log.error("Falha ao preparar diretório temporário da coleta mensal: mes={}, erro={}",
					mes, e.getMessage());
			return new ResultadoColetaMensal(mes, Set.of(), pendentes, 0, 0);
		} finally {
			removerDiretorioTemporario(diretorioTemporario);
		}
	}

	private InpeCsvParser.ParticionamentoMensal baixarParticoesComRetry(YearMonth mes,
			Path diretorioTemporario, FonteQueimada fonte) {
		int maxTentativas = properties.http().maxAttempts();
		for (int tentativa = 1; tentativa <= maxTentativas; tentativa++) {
			try {
				log.info("Particionando CSV mensal do INPE: mes={}, tentativa={}/{}",
						mes, tentativa, maxTentativas);
				return client.baixarEParticionarMensal(mes, diretorioTemporario);
			} catch (InpeIntegrationException e) {
				log.warn("Falha ao baixar/particionar mês {}: tentativa={}/{}, tipo={}, erro={}",
						mes, tentativa, maxTentativas, e.getClass().getSimpleName(), e.getMessage());
				if (tentativa == maxTentativas) {
					registrarFalhaMensal(fonte, mes, e);
					return null;
				}
				limparConteudoDiretorio(diretorioTemporario);
				aplicarBackoff(properties.http().retryBackoff().toMillis());
			}
		}
		return null;
	}

	private ResultadoColetaMensal publicarParticoesDiarias(YearMonth mes, Set<LocalDate> pendentes,
			InpeCsvParser.ParticionamentoMensal particoes, FonteQueimada fonte) {
		Set<LocalDate> publicados = new HashSet<>();
		Set<LocalDate> falhas = new HashSet<>();
		long recebidos = 0;
		long aceitos = 0;

		for (LocalDate data : pendentes.stream().sorted().toList()) {
			try {
				Path arquivoDia = particoes.arquivosPorDia().get(data);
				InpeCsvParser.ResultadoParse parse = arquivoDia != null
						? processarArquivoDiario(arquivoDia)
						: resultadoVazio(particoes.hashConteudoSha256(), data);
				ResultadoColetaQueimada resultado = publicacaoService.publicarLoteFocos(
						fonte, data, "csv-mensal-dia-v2", parse.hashConteudoSha256(),
						parse.focos(), Instant.now(), null);
				if (resultado.publicado() || resultado.status() == br.com.arqueatec.backend.domain.queimadas.StatusLoteQueimada.PUBLICADO) {
					publicados.add(data);
					recebidos += resultado.recebidos();
					aceitos += resultado.aceitos();
				} else {
					falhas.add(data);
				}
			} catch (Exception e) {
				falhas.add(data);
				log.error("Falha ao publicar partição diária mensal: mes={}, data={}, erro={}",
						mes, data, e.getMessage(), e);
			}
		}

		if (!publicados.isEmpty()) {
			invalidarCaches();
			registrarMetrica("sucesso_mensal_diario", "none");
		}
		if (!falhas.isEmpty()) {
			registrarMetrica("falha_mensal_diario", "particao_diaria");
		}
		return new ResultadoColetaMensal(mes, publicados, falhas, recebidos, aceitos);
	}

	private InpeCsvParser.ResultadoParse processarArquivoDiario(Path arquivo) {
		return client.processarParticaoDiaria(arquivo);
	}

	private Set<LocalDate> normalizarDiasPendentes(YearMonth mes, Set<LocalDate> diasPendentes) {
		Set<LocalDate> normalizados = new HashSet<>();
		for (LocalDate data : diasPendentes) {
			if (data == null || !YearMonth.from(data).equals(mes)) {
				throw new IllegalArgumentException("Toda competência pendente deve pertencer ao mês " + mes);
			}
			normalizados.add(data);
		}
		return Set.copyOf(normalizados);
	}

	private InpeCsvParser.ResultadoParse resultadoVazio(String hashMensal, LocalDate data) {
		return new InpeCsvParser.ResultadoParse(List.of(), sha256(hashMensal + "|" + data), 0);
	}

	private void registrarFalhaMensal(FonteQueimada fonte, YearMonth mes, InpeIntegrationException e) {
		String codigoErro = classificarErro(e);
		publicacaoService.registrarFalhaColeta(fonte, mes.atDay(1), mes.atEndOfMonth(),
				"csv-mensal-particionado-v2", codigoErro, truncarTexto(e.getMessage(), 490),
				Instant.now(), null);
		registrarMetrica("falha_mensal", codigoErro);
	}

	private static String sha256(String valor) {
		try {
			byte[] hash = MessageDigest.getInstance("SHA-256")
					.digest(valor.getBytes(StandardCharsets.UTF_8));
			return HexFormat.of().formatHex(hash);
		} catch (NoSuchAlgorithmException e) {
			throw new IllegalStateException("SHA-256 indisponível", e);
		}
	}

	private void limparConteudoDiretorio(Path diretorio) {
		if (diretorio == null || !Files.exists(diretorio)) {
			return;
		}
		try (var caminhos = Files.list(diretorio)) {
			for (Path caminho : caminhos.toList()) {
				Files.deleteIfExists(caminho);
			}
		} catch (java.io.IOException e) {
			log.warn("Não foi possível limpar partições temporárias para retry: diretorio={}, erro={}",
					diretorio, e.getMessage());
		}
	}

	private void removerDiretorioTemporario(Path diretorio) {
		if (diretorio == null || !Files.exists(diretorio)) {
			return;
		}
		try (var caminhos = Files.walk(diretorio)) {
			for (Path caminho : caminhos.sorted(Comparator.reverseOrder()).toList()) {
				Files.deleteIfExists(caminho);
			}
		} catch (java.io.IOException e) {
			log.warn("Não foi possível remover diretório temporário da coleta: diretorio={}, erro={}",
					diretorio, e.getMessage());
		}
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
