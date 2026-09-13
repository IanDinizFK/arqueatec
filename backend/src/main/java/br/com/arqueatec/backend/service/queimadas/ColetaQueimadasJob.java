package br.com.arqueatec.backend.service.queimadas;

import br.com.arqueatec.backend.config.QueimadasProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.util.Objects;
import java.util.concurrent.atomic.AtomicBoolean;

/**
 * Job agendado de coleta diária de focos do INPE.
 * Executa às 10h30 em America/Sao_Paulo conforme especificação técnica AC-001.
 * Utiliza bloqueio atômico local para impedir execuções simultâneas.
 */
@Component
public class ColetaQueimadasJob {
	private static final Logger log = LoggerFactory.getLogger(ColetaQueimadasJob.class);

	private final ColetaInpeService coletaInpeService;
	private final QueimadasProperties properties;
	private final AreaQueimadaMensalService areaQueimadaService;
	private final AtomicBoolean executando = new AtomicBoolean(false);

	public ColetaQueimadasJob(ColetaInpeService coletaInpeService, QueimadasProperties properties) {
		this(coletaInpeService, properties, null);
	}

	@org.springframework.beans.factory.annotation.Autowired
	public ColetaQueimadasJob(
			ColetaInpeService coletaInpeService,
			QueimadasProperties properties,
			@org.springframework.beans.factory.annotation.Autowired(required = false) AreaQueimadaMensalService areaQueimadaService) {
		this.coletaInpeService = Objects.requireNonNull(coletaInpeService, "coletaInpeService");
		this.properties = Objects.requireNonNull(properties, "properties");
		this.areaQueimadaService = areaQueimadaService;
	}

	@Scheduled(
			cron = "${arqueatec.queimadas.scheduler.cron:0 30 10 * * *}",
			zone = "${arqueatec.queimadas.scheduler.timezone:America/Sao_Paulo}"
	)
	public void executar() {
		if (!executando.compareAndSet(false, true)) {
			log.warn("Disparo do job de coleta ignorado: execução local concorrente já em andamento.");
			return;
		}

		try {
			log.info("Iniciando execução do job agendado de coleta de queimadas (timezone={})...",
					properties.scheduler().timezone());
			ResultadoColetaQueimada resultado = coletaInpeService.executarColetaDiaria();
			log.info("Job de coleta finalizado: status={}, recebidos={}, aceitos={}, codigoErro={}",
					resultado.status(), resultado.recebidos(), resultado.aceitos(), resultado.codigoErro());

			if (areaQueimadaService != null) {
				try {
					int anoAtual = java.time.LocalDate.now(properties.scheduler().zoneId()).getYear();
					areaQueimadaService.sincronizarCompetenciasAusentes(anoAtual, null);
				} catch (Exception e) {
					log.warn("Sincronização agendada de áreas MapBiomas falhou (não bloqueante): {}", e.getMessage());
				}
			}
		} catch (Exception e) {
			log.error("Falha inesperada durante execução do job de coleta de queimadas: {}", e.getMessage(), e);
		} finally {
			executando.set(false);
		}
	}

	/** Informa se o job está atualmente em execução (útil para testes de concorrência). */
	public boolean isExecutando() {
		return executando.get();
	}
}
