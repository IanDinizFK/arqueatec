package br.com.arqueatec.backend.service;

import br.com.arqueatec.backend.domain.auditoria.AcaoAuditoria;
import br.com.arqueatec.backend.domain.auditoria.Auditoria;
import br.com.arqueatec.backend.domain.auditoria.ResultadoAuditoria;
import br.com.arqueatec.backend.config.AuditoriaProperties;
import br.com.arqueatec.backend.observability.CorrelationContext;
import br.com.arqueatec.backend.observability.OperationalMetrics;
import br.com.arqueatec.backend.repository.AuditoriaRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Collection;
import java.util.Objects;
import java.util.TreeSet;
import java.util.regex.Pattern;

/** Registra explicitamente metadados de mutações, nunca valores do domínio. */
@Service
public class AuditoriaService {
	private static final Pattern SAFE_NAME = Pattern.compile("^[a-z][a-z0-9_]{0,79}$");
	private final AuditoriaRepository repository;
	private final CorrelationContext correlationContext;
	private final Clock clock;
	private final AuditoriaProperties properties;
	private final OperationalMetrics metrics;

	public AuditoriaService(AuditoriaRepository repository, CorrelationContext correlationContext, Clock clock,
			AuditoriaProperties properties, OperationalMetrics metrics) {
		this.repository = repository;
		this.correlationContext = correlationContext;
		this.clock = clock;
		this.properties = properties;
		this.metrics = metrics;
	}

	@Transactional
	public Auditoria registrar(Long usuarioId, String recurso, Long recursoId, AcaoAuditoria acao,
			ResultadoAuditoria resultado, Collection<String> camposAlterados) {
		String recursoSeguro = nomeSeguro(recurso, "recurso");
		String campos = normalizarCampos(camposAlterados);
		Instant agora = clock.instant();
		try {
			Instant retencaoAte = agora.atZone(ZoneOffset.UTC).plus(properties.retention()).toInstant();
			return repository.save(Auditoria.registrar(usuarioId, recursoSeguro, recursoId, acao, resultado,
					campos, correlationContext.requireCurrentId(), agora, retencaoAte));
		} catch (RuntimeException exception) {
			metrics.auditFailure();
			throw exception;
		}
	}

	private static String normalizarCampos(Collection<String> campos) {
		if (campos == null || campos.isEmpty()) return null;
		TreeSet<String> seguros = new TreeSet<>();
		campos.forEach(campo -> seguros.add(nomeSeguro(campo, "campo")));
		String resultado = String.join(",", seguros);
		if (resultado.length() > 1000) throw new IllegalArgumentException("Lista de campos excede o limite");
		return resultado;
	}

	private static String nomeSeguro(String valor, String tipo) {
		Objects.requireNonNull(valor, tipo);
		if (!SAFE_NAME.matcher(valor).matches()) throw new IllegalArgumentException(tipo + " inválido");
		return valor;
	}
}
