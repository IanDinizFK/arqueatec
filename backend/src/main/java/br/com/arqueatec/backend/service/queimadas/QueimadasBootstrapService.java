package br.com.arqueatec.backend.service.queimadas;

import br.com.arqueatec.backend.config.QueimadasProperties;
import br.com.arqueatec.backend.domain.queimadas.StatusLoteQueimada;
import br.com.arqueatec.backend.repository.queimadas.LoteQueimadaRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.YearMonth;
import java.util.HashSet;
import java.util.List;
import java.util.Objects;
import java.util.Set;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.atomic.AtomicBoolean;

/**
 * Bootstrap assíncrono do subsistema de queimadas (AC-001, AC-005, AC-008).
 * Caso a base inicial esteja incompleta, executa recomposição histórica inteligente:
 * 1. Backfill dos meses fechados ausentes via arquivos consolidados mensais do INPE;
 * 2. Preenchimento de dias recentes do mês corrente via arquivos diários disponíveis;
 * 3. Garante que a API saia do estado 503 e suporte as janelas de 30d, 90d, 180d e 365d.
 */
@Service
public class QueimadasBootstrapService {
	private static final Logger log = LoggerFactory.getLogger(QueimadasBootstrapService.class);
	private static final String FONTE_INPE = "INPE";

	private final ColetaInpeService coletaInpeService;
	private final LoteQueimadaRepository loteRepository;
	private final QueimadasProperties properties;
	private final AreaQueimadaMensalService areaQueimadaService;
	private final boolean bootstrapEnabled;
	private final int historyDays;
	private final AtomicBoolean executado = new AtomicBoolean(false);

	public QueimadasBootstrapService(
			ColetaInpeService coletaInpeService,
			LoteQueimadaRepository loteRepository,
			QueimadasProperties properties,
			@Value("${arqueatec.queimadas.bootstrap.enabled:true}") boolean bootstrapEnabled,
			@Value("${arqueatec.queimadas.bootstrap.history-days:365}") int historyDays) {
		this(coletaInpeService, loteRepository, properties, null, bootstrapEnabled, historyDays);
	}

	@org.springframework.beans.factory.annotation.Autowired
	public QueimadasBootstrapService(
			ColetaInpeService coletaInpeService,
			LoteQueimadaRepository loteRepository,
			QueimadasProperties properties,
			@org.springframework.beans.factory.annotation.Autowired(required = false) AreaQueimadaMensalService areaQueimadaService,
			@Value("${arqueatec.queimadas.bootstrap.enabled:true}") boolean bootstrapEnabled,
			@Value("${arqueatec.queimadas.bootstrap.history-days:365}") int historyDays) {
		this.coletaInpeService = Objects.requireNonNull(coletaInpeService, "coletaInpeService");
		this.loteRepository = Objects.requireNonNull(loteRepository, "loteRepository");
		this.properties = Objects.requireNonNull(properties, "properties");
		this.areaQueimadaService = areaQueimadaService;
		this.bootstrapEnabled = bootstrapEnabled;
		if (historyDays < 1 || historyDays > 365) {
			throw new IllegalArgumentException("historyDays deve estar entre 1 e 365");
		}
		this.historyDays = historyDays;
	}

	@EventListener(ApplicationReadyEvent.class)
	public void aoAplicacaoPronta() {
		if (!bootstrapEnabled || !executado.compareAndSet(false, true)) {
			return;
		}

		LocalDate fim = LocalDate.now(properties.scheduler().zoneId()).minusDays(1);
		LocalDate inicio = fim.minusDays(historyDays - 1L);
		Set<LocalDate> publicadas = buscarCompetenciasPublicadas(inicio, fim);

		if (publicadas.size() < historyDays) {
			log.info("Histórico de queimadas incompleto ({}/{} dias). Disparando recomposição assíncrona...",
					publicadas.size(), historyDays);
			CompletableFuture.runAsync(this::executarBootstrap);
		} else {
			log.info("Histórico de queimadas já cobre os últimos {} dias. Bootstrap ignorado.", historyDays);
		}
	}

	/**
	 * Disponibiliza primeiro a competência mais recente e recompõe, em seguida, todas as
	 * lacunas dos últimos {@code historyDays}.
	 * Adota estratégia híbrida: arquivos mensais para meses fechados (evitando erros 404 em
	 * arquivos diários purgados pelo INPE) e arquivos diários para o mês corrente.
	 */
	public ResultadoColetaQueimada executarBootstrap() {
		try {
			LocalDate ontem = LocalDate.now(properties.scheduler().zoneId()).minusDays(1);
			LocalDate inicio = ontem.minusDays(historyDays - 1L);
			Set<LocalDate> publicadas = buscarCompetenciasPublicadas(inicio, ontem);

			log.info("Iniciando bootstrap de queimadas. Cobertura inicial: {}/{} dias. Período alvo: {} a {}",
					publicadas.size(), historyDays, inicio, ontem);

			ResultadoColetaQueimada resultado = null;

			// 1. Prioridade imediata: garantir que ontem esteja publicado para que a API saia de 503
			if (!publicadas.contains(ontem)) {
				log.info("Executando coleta inicial de bootstrap para data={}", ontem);
				resultado = coletaInpeService.executarColeta(ontem);
				if (resultado != null && (resultado.publicado() || resultado.status() == StatusLoteQueimada.PUBLICADO)) {
					publicadas.add(ontem);
				} else {
					LocalDate anteontem = ontem.minusDays(1);
					if (!publicadas.contains(anteontem)) {
						log.warn("Coleta de ontem ({}) não publicou lote. Tentando anteontem ({})...", ontem, anteontem);
						resultado = coletaInpeService.executarColeta(anteontem);
						if (resultado != null && (resultado.publicado() || resultado.status() == StatusLoteQueimada.PUBLICADO)) {
							publicadas.add(anteontem);
						}
					}
				}
			}

			// 2. Fase Mensal: Recompor meses fechados ausentes dos últimos historyDays
			YearMonth mesInicio = YearMonth.from(inicio);
			YearMonth mesAtual = YearMonth.from(ontem);

			int mesesPreenchidos = 0;
			int mesesFalhas = 0;

			for (YearMonth mes = mesAtual.minusMonths(1); !mes.isBefore(mesInicio); mes = mes.minusMonths(1)) {
				LocalDate primeiroDia = mes.atDay(1).isBefore(inicio) ? inicio : mes.atDay(1);
				LocalDate ultimoDia = mes.atEndOfMonth().isAfter(ontem) ? ontem : mes.atEndOfMonth();

				boolean mesCompleto = true;
				for (LocalDate d = primeiroDia; !d.isAfter(ultimoDia); d = d.plusDays(1)) {
					if (!publicadas.contains(d)) {
						mesCompleto = false;
						break;
					}
				}

				if (!mesCompleto) {
					log.info("Mês {} incompleto na base. Executando coleta mensal de backfill...", mes);
					Set<LocalDate> diasPendentes = new HashSet<>();
					for (LocalDate d = primeiroDia; !d.isAfter(ultimoDia); d = d.plusDays(1)) {
						if (!publicadas.contains(d)) {
							diasPendentes.add(d);
						}
					}
					ColetaInpeService.ResultadoColetaMensal resMensal =
							coletaInpeService.executarColetaMensal(mes, diasPendentes);
					publicadas.addAll(resMensal.diasPublicados());
					if (resMensal.diasComFalha().isEmpty()
							&& resMensal.diasPublicados().containsAll(diasPendentes)) {
						mesesPreenchidos++;
					} else {
						mesesFalhas++;
						log.warn("Coleta mensal parcial: mes={}, publicados={}, falhas={}, pendentes={}",
								mes, resMensal.diasPublicados().size(), resMensal.diasComFalha().size(),
								diasPendentes.size());
					}
				}
			}

			// 3. Fase Diária: Preencher lacunas recentes (onde arquivos diários existem no INPE)
			int diasPreenchidos = 0;
			int diasFalhas = 0;
			LocalDate limiteDiarioDisponivel = LocalDate.now(properties.scheduler().zoneId()).minusDays(30);

			for (LocalDate data = ontem; !data.isBefore(inicio); data = data.minusDays(1)) {
				if (publicadas.contains(data)) {
					continue;
				}
				// Tenta download diário apenas dentro da janela de retenção de ~30 dias do INPE
				if (!data.isBefore(limiteDiarioDisponivel)) {
					ResultadoColetaQueimada resDiario = coletaInpeService.executarColeta(data);
					if (resDiario != null && (resDiario.publicado() || resDiario.status() == StatusLoteQueimada.PUBLICADO)) {
						diasPreenchidos++;
						publicadas.add(data);
						if (resultado == null) {
							resultado = resDiario;
						}
					} else {
						diasFalhas++;
					}
				}
			}

			// 4. Fase MapBiomas: Sincronizar áreas queimadas mensais para o ano corrente e anterior
			if (areaQueimadaService != null) {
				try {
					int anoAtual = YearMonth.from(ontem).getYear();
					log.info("Executando sincronização assíncrona de áreas do MapBiomas para os anos {} e {}...", anoAtual, anoAtual - 1);
					areaQueimadaService.sincronizarCompetenciasAusentes(anoAtual, null);
					areaQueimadaService.sincronizarCompetenciasAusentes(anoAtual - 1, null);
				} catch (Exception e) {
					log.warn("Sincronização de áreas MapBiomas falhou durante bootstrap (não bloqueante): {}", e.getMessage());
				}
			}

			log.info("Bootstrap de queimadas concluído: mesesPreenchidos={}, mesesFalhas={}, diasPreenchidos={}, diasFalhas={}, cobertura={}/{} dias.",
					mesesPreenchidos, mesesFalhas, diasPreenchidos, diasFalhas, publicadas.size(), historyDays);
			return resultado;
		} catch (Exception e) {
			log.error("Falha ao executar bootstrap de queimadas: {}", e.getMessage(), e);
			return null;
		}
	}

	private Set<LocalDate> buscarCompetenciasPublicadas(LocalDate inicio, LocalDate fim) {
		Set<LocalDate> datas = new HashSet<>();
		List<LocalDate> diretas = loteRepository.buscarCompetenciasPublicadas(
				FONTE_INPE, StatusLoteQueimada.PUBLICADO, inicio, fim);
		if (diretas != null) {
			datas.addAll(diretas);
		}

		List<br.com.arqueatec.backend.domain.queimadas.LoteQueimada> lotes = loteRepository.buscarLotesPublicadosNoIntervalo(
				FONTE_INPE, StatusLoteQueimada.PUBLICADO, inicio, fim);
		if (lotes != null) {
			for (var lote : lotes) {
				LocalDate d = lote.getCompetenciaInicio().isBefore(inicio) ? inicio : lote.getCompetenciaInicio();
				LocalDate ate = lote.getCompetenciaFim().isAfter(fim) ? fim : lote.getCompetenciaFim();
				while (!d.isAfter(ate)) {
					datas.add(d);
					d = d.plusDays(1);
				}
			}
		}
		return datas;
	}
}
