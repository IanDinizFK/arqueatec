package br.com.arqueatec.backend.domain.queimadas;

import java.util.Objects;

/** Estados persistidos de um lote de ingestão de queimadas. */
public enum StatusLoteQueimada {
	PROCESSANDO,
	PUBLICADO,
	REJEITADO;

	/** Informa se a transição mantém o ciclo de vida permitido para o lote. */
	public boolean podeTransicionarPara(StatusLoteQueimada destino) {
		StatusLoteQueimada estadoDestino = Objects.requireNonNull(destino, "destino");
		if (this == estadoDestino) {
			return true;
		}
		return this == PROCESSANDO && (estadoDestino == PUBLICADO || estadoDestino == REJEITADO);
	}

	public boolean estaFinalizado() {
		return this != PROCESSANDO;
	}
}
