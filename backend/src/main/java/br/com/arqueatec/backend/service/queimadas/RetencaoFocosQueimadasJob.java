package br.com.arqueatec.backend.service.queimadas;

import br.com.arqueatec.backend.config.QueimadasProperties;
import br.com.arqueatec.backend.repository.queimadas.FocoQueimadaRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.Objects;

/**
 * Job agendado de purga de retenção de detecções individuais de focos de queimadas.
 * Preserva integralmente lotes, agregados diários territoriais e retratos de fontes (AC-003).
 */
@Component
public class RetencaoFocosQueimadasJob {
	private static final Logger log = LoggerFactory.getLogger(RetencaoFocosQueimadasJob.class);

	private final FocoQueimadaRepository focoRepository;
	private final QueimadasProperties properties;

	public RetencaoFocosQueimadasJob(FocoQueimadaRepository focoRepository, QueimadasProperties properties) {
		this.focoRepository = Objects.requireNonNull(focoRepository, "focoRepository");
		this.properties = Objects.requireNonNull(properties, "properties");
	}

	@Scheduled(cron = "${arqueatec.queimadas.retention.cron:0 0 4 * * *}")
	@Transactional
	public int executarRetencao() {
		Instant limiteRetencao = calcularLimiteRetencao();
		log.info("Iniciando purga de retenção de focos anteriores a {} (regra={})...",
				limiteRetencao, properties.retention().focoPeriod());

		int excluidos = focoRepository.excluirFocosAnterioresA(limiteRetencao);

		log.info("Purga de retenção concluída: {} focos expirados removidos. Agregados e lotes preservados.", excluidos);
		return excluidos;
	}

	public Instant calcularLimiteRetencao() {
		LocalDate hojeUtc = LocalDate.now(ZoneOffset.UTC);
		LocalDate limiteData = hojeUtc.minus(properties.retention().focoPeriod());
		return limiteData.atStartOfDay(ZoneOffset.UTC).toInstant();
	}
}
