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
import java.util.HashSet;
import java.util.Objects;
import java.util.Set;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.atomic.AtomicBoolean;

/**
 * Bootstrap assíncrono do subsistema de queimadas (AC-001, AC-005, AC-008).
 * Caso a base inicial esteja vazia (sem nenhum lote publicado), dispara a coleta
 * inicial em segundo plano para que a API saia do estado 503 (indisponível).
 */
@Service
public class QueimadasBootstrapService {
	private static final Logger log = LoggerFactory.getLogger(QueimadasBootstrapService.class);
	private static final String FONTE_INPE = "INPE";

	private final ColetaInpeService coletaInpeService;
	private final LoteQueimadaRepository loteRepository;
	private final QueimadasProperties properties;
	private final boolean bootstrapEnabled;
	private final int historyDays;
	private final AtomicBoolean executado = new AtomicBoolean(false);

	public QueimadasBootstrapService(
			ColetaInpeService coletaInpeService,
			LoteQueimadaRepository loteRepository,
			QueimadasProperties properties,
			@Value("${arqueatec.queimadas.bootstrap.enabled:true}") boolean bootstrapEnabled,
			@Value("${arqueatec.queimadas.bootstrap.history-days:365}") int historyDays) {
		this.coletaInpeService = Objects.requireNonNull(coletaInpeService, "coletaInpeService");
		this.loteRepository = Objects.requireNonNull(loteRepository, "loteRepository");
		this.properties = Objects.requireNonNull(properties, "properties");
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
	 * lacunas dos últimos {@code historyDays}. A execução é idempotente e não baixa dias
	 * que já possuem lote publicado.
	 */
	public ResultadoColetaQueimada executarBootstrap() {
		try {
			LocalDate ontem = LocalDate.now(properties.scheduler().zoneId()).minusDays(1);
			LocalDate inicio = ontem.minusDays(historyDays - 1L);
			Set<LocalDate> publicadas = buscarCompetenciasPublicadas(inicio, ontem);
			Set<LocalDate> tentadas = new HashSet<>();
			ResultadoColetaQueimada resultado = null;

			if (!publicadas.contains(ontem)) {
				log.info("Executando coleta inicial de bootstrap para data={}", ontem);
				resultado = coletaInpeService.executarColeta(ontem);
				tentadas.add(ontem);
				if (resultado.publicado() || resultado.status() == StatusLoteQueimada.PUBLICADO) {
					publicadas.add(ontem);
				}
			}

			if (resultado != null && !resultado.publicado() && resultado.status() != StatusLoteQueimada.PUBLICADO) {
				LocalDate anteontem = ontem.minusDays(1);
				if (!publicadas.contains(anteontem)) {
					log.warn("Coleta de ontem ({}) não publicou lote (status={}, erro={}). Tentando anteontem ({})...",
							ontem, resultado.status(), resultado.codigoErro(), anteontem);
					resultado = coletaInpeService.executarColeta(anteontem);
					tentadas.add(anteontem);
					if (resultado.publicado() || resultado.status() == StatusLoteQueimada.PUBLICADO) {
						publicadas.add(anteontem);
					}
				}
			}

			int preenchidos = 0;
			int falhas = 0;
			// Prioriza as janelas mais usadas: preenche primeiro os dias mais recentes.
			for (LocalDate data = ontem; !data.isBefore(inicio); data = data.minusDays(1)) {
				if (publicadas.contains(data) || tentadas.contains(data)) {
					continue;
				}
				ResultadoColetaQueimada historico = coletaInpeService.executarColeta(data);
				if (historico.publicado() || historico.status() == StatusLoteQueimada.PUBLICADO) {
					preenchidos++;
				} else {
					falhas++;
				}
			}

			log.info("Bootstrap de queimadas concluído: diasPreenchidos={}, diasComFalha={}, coberturaAlvo={}",
					preenchidos, falhas, historyDays);
			return resultado;
		} catch (Exception e) {
			log.error("Falha ao executar bootstrap de queimadas: {}", e.getMessage(), e);
			return null;
		}
	}

	private Set<LocalDate> buscarCompetenciasPublicadas(LocalDate inicio, LocalDate fim) {
		return new HashSet<>(loteRepository.buscarCompetenciasPublicadas(
				FONTE_INPE, StatusLoteQueimada.PUBLICADO, inicio, fim));
	}
}
