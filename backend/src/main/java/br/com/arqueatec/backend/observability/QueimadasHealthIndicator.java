package br.com.arqueatec.backend.observability;

import br.com.arqueatec.backend.domain.queimadas.RetratoQueimada;
import br.com.arqueatec.backend.repository.queimadas.RetratoQueimadaRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.health.contributor.Health;
import org.springframework.boot.health.contributor.Status;
import org.springframework.boot.health.contributor.HealthIndicator;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.time.Instant;
import java.util.Objects;
import java.util.Optional;

/**
 * Indicador de prontidão (readiness) para o subsistema de queimadas (AC-001, AC-008).
 * Valida a existência de pelo menos um lote válido publicado do INPE na base.
 * Não depende da disponibilidade instantânea síncrona dos endpoints externos do INPE/MapBiomas.
 */
@Component("queimadas")
public class QueimadasHealthIndicator implements HealthIndicator {
	private static final Logger log = LoggerFactory.getLogger(QueimadasHealthIndicator.class);
	private static final String FONTE_INPE = "INPE";
	/**
	 * Ainda não houve coleta publicada (ex.: deploy novo). Não é falha da aplicação: notícias, contatos
	 * e painel funcionam. Responde 200 (management.endpoint.health.status.http-mapping) e fica visível
	 * para alertas de monitoramento; erro de acesso ao banco continua DOWN.
	 */
	public static final Status SEM_DADOS = new Status("SEM_DADOS", "Nenhum lote válido publicado ainda");

	private final RetratoQueimadaRepository retratoRepository;

	public QueimadasHealthIndicator(RetratoQueimadaRepository retratoRepository) {
		this.retratoRepository = Objects.requireNonNull(retratoRepository, "retratoRepository");
	}

	@Override
	public Health health() {
		try {
			Optional<RetratoQueimada> optRetrato = retratoRepository.buscarPorFonteCodigoComLote(FONTE_INPE);

			if (optRetrato.isEmpty() || optRetrato.get().getLoteValido() == null) {
				return Health.status(SEM_DADOS)
						.withDetail("fonte", FONTE_INPE)
						.withDetail("motivo", "Nenhum lote válido publicado no sistema")
						.build();
			}

			RetratoQueimada retrato = optRetrato.get();
			Instant ultimaPublicacao = retrato.getUltimaPublicacao();
			long horasDesdePublicacao = ultimaPublicacao != null
					? Duration.between(ultimaPublicacao, Instant.now()).toHours()
					: -1;

			boolean desatualizado = horasDesdePublicacao > 36;

			return Health.up()
					.withDetail("fonte", FONTE_INPE)
					.withDetail("estado", retrato.getEstado().name())
					.withDetail("competencia", String.valueOf(retrato.getCompetencia()))
					.withDetail("horasDesdePublicacao", horasDesdePublicacao)
					.withDetail("desatualizado", desatualizado)
					.build();

		} catch (Exception e) {
			log.warn("Falha ao avaliar indicador de saúde de queimadas: {}", e.getMessage());
			return Health.down()
					.withDetail("erro", e.getClass().getSimpleName())
					.build();
		}
	}
}
