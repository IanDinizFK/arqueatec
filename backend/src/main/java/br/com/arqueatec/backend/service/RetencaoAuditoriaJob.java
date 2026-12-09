package br.com.arqueatec.backend.service;

import br.com.arqueatec.backend.config.AuditoriaProperties;
import br.com.arqueatec.backend.domain.auditoria.Auditoria;
import br.com.arqueatec.backend.observability.OperationalMetrics;
import br.com.arqueatec.backend.repository.AuditoriaRepository;
import br.com.arqueatec.backend.repository.ContatoExportacaoRepository;
import org.springframework.boot.autoconfigure.condition.ConditionalOnBean;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.PageRequest;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.ZoneOffset;
import java.util.List;

/** Elimina metadados vencidos em lotes limitados, sem registrar seu conteúdo. */
@Service
@ConditionalOnBean(AuditoriaRepository.class)
public class RetencaoAuditoriaJob {
	private static final Logger log = LoggerFactory.getLogger(RetencaoAuditoriaJob.class);
	private final AuditoriaRepository repository;
	private final ContatoExportacaoRepository exportacaoRepository;
	private final AuditoriaProperties properties;
	private final OperationalMetrics metrics;
	private final Clock clock;

	public RetencaoAuditoriaJob(AuditoriaRepository repository, ContatoExportacaoRepository exportacaoRepository,
			AuditoriaProperties properties,
			OperationalMetrics metrics, Clock clock) {
		this.repository = repository;
		this.exportacaoRepository = exportacaoRepository;
		this.properties = properties;
		this.metrics = metrics;
		this.clock = clock;
	}

	@Scheduled(cron = "${arqueatec.audit.retention-cron}", zone = "UTC")
	@Transactional
	public int eliminarVencidas() {
		try {
			List<Auditoria> vencidas = repository.findByRetencaoAteBeforeOrderByRetencaoAteAsc(
					clock.instant(), PageRequest.of(0, properties.batchSize()));
			repository.deleteAllInBatch(vencidas);
			int exportacoes = exportacaoRepository.excluirAnterioresA(
					clock.instant().atZone(ZoneOffset.UTC).minus(properties.retention()).toInstant());
			metrics.retentionSuccess();
			log.info("Retenção de auditoria concluída: removidos={} exportacoes_removidas={}", vencidas.size(), exportacoes);
			return vencidas.size();
		} catch (RuntimeException exception) {
			metrics.retentionFailure();
			log.error("Falha na retenção de auditoria: tipo={}", exception.getClass().getName());
			throw exception;
		}
	}
}
