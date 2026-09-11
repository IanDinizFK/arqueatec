package br.com.arqueatec.backend.observability;

import org.springframework.stereotype.Component;

import java.util.Optional;
import java.util.UUID;

/** Contexto por thread contendo somente o UUID validado da requisição atual. */
@Component
public class CorrelationContext {
	private final ThreadLocal<UUID> current = new ThreadLocal<>();

	void set(UUID correlationId) { current.set(correlationId); }
	void clear() { current.remove(); }
	public Optional<UUID> currentId() { return Optional.ofNullable(current.get()); }
	public UUID requireCurrentId() {
		return currentId().orElseThrow(() -> new IllegalStateException("Correlation ID indisponível"));
	}
}
