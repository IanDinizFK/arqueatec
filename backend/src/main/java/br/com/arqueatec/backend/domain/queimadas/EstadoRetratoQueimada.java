package br.com.arqueatec.backend.domain.queimadas;

import java.util.Objects;

/** Estado de disponibilidade do último retrato persistido de uma fonte. */
public enum EstadoRetratoQueimada {
	ATUAL,
	DESATUALIZADO,
	INDISPONIVEL;

	/** Permite somente transições coerentes com a preservação do último lote válido. */
	public boolean podeTransicionarPara(EstadoRetratoQueimada destino) {
		EstadoRetratoQueimada estadoDestino = Objects.requireNonNull(destino, "destino");
		if (this == estadoDestino) {
			return true;
		}
		return switch (this) {
			case INDISPONIVEL -> estadoDestino == ATUAL;
			case ATUAL -> estadoDestino == DESATUALIZADO;
			case DESATUALIZADO -> estadoDestino == ATUAL;
		};
	}
}
