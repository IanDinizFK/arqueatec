package br.com.arqueatec.backend.observability;

import br.com.arqueatec.backend.domain.queimadas.RetratoQueimada;
import br.com.arqueatec.backend.repository.queimadas.RetratoQueimadaRepository;
import io.micrometer.core.instrument.Counter;
import io.micrometer.core.instrument.Gauge;
import io.micrometer.core.instrument.MeterRegistry;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.Objects;

/**
 * Registro de métricas operacionais com tags fechadas para o subsistema QueimadasR (AC-001, AC-008).
 * Exporta para o Prometheus contadores de coletas, volume de focos, rate limits e idade do retrato.
 */
@Component
public class QueimadasMetrics {

	private static final String FONTE_INPE = "INPE";
	private final MeterRegistry meterRegistry;
	private final RetratoQueimadaRepository retratoRepository;

	@org.springframework.beans.factory.annotation.Autowired
	public QueimadasMetrics(
			ObjectProvider<MeterRegistry> meterRegistryProvider,
			RetratoQueimadaRepository retratoRepository) {
		this(meterRegistryProvider != null ? meterRegistryProvider.getIfAvailable() : null, retratoRepository);
	}

	public QueimadasMetrics(
			MeterRegistry meterRegistry,
			RetratoQueimadaRepository retratoRepository) {
		this.meterRegistry = meterRegistry;
		this.retratoRepository = Objects.requireNonNull(retratoRepository, "retratoRepository");

		if (this.meterRegistry != null) {
			Gauge.builder("arqueatec.queimadas.idade_retrato_horas", this, QueimadasMetrics::calcularIdadeRetratoHoras)
					.description("Idade em horas da competência do último lote válido publicado do INPE")
					.register(this.meterRegistry);
		}
	}

	public void registrarColeta(String fonte, String resultado, String motivo) {
		if (meterRegistry == null) {
			return;
		}
		Counter.builder("arqueatec.queimadas.coletas")
				.tag("fonte", fonte != null ? fonte : "unknown")
				.tag("resultado", resultado != null ? resultado : "unknown")
				.tag("motivo", motivo != null ? motivo : "none")
				.register(meterRegistry)
				.increment();
	}

	public void registrarFocosIngeridos(long quantidade) {
		if (meterRegistry == null || quantidade <= 0) {
			return;
		}
		Counter.builder("arqueatec.queimadas.focos_ingeridos")
				.tag("fonte", FONTE_INPE)
				.register(meterRegistry)
				.increment(quantidade);
	}

	public void registrarBloqueioRateLimit() {
		if (meterRegistry == null) {
			return;
		}
		Counter.builder("arqueatec.queimadas.rate_limit_bloqueios")
				.register(meterRegistry)
				.increment();
	}

	public void registrarPayloadExcedido(String tipoRecurso) {
		if (meterRegistry == null) {
			return;
		}
		Counter.builder("arqueatec.queimadas.payload_excedido")
				.tag("recurso", tipoRecurso != null ? tipoRecurso : "geral")
				.register(meterRegistry)
				.increment();
	}

	public double calcularIdadeRetratoHoras() {
		try {
			return retratoRepository.buscarPorFonteCodigoComLote(FONTE_INPE)
					.filter(r -> r.getCompetencia() != null && r.getLoteValido() != null)
					.map(r -> {
						LocalDate comp = r.getCompetencia();
						long horas = Duration.between(comp.atStartOfDay(ZoneOffset.UTC), LocalDate.now(ZoneOffset.UTC).atStartOfDay(ZoneOffset.UTC)).toHours();
						return (double) Math.max(0, horas);
					})
					.orElse(-1.0);
		} catch (Exception e) {
			return -1.0;
		}
	}
}
