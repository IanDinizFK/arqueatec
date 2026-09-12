package br.com.arqueatec.backend.integration.queimadas.mapbiomas;

import java.util.Objects;

/** Exceção base de falha de integração ou contrato com a API do MapBiomas. */
public abstract class MapBiomasIntegrationException extends RuntimeException {
	private final String codigoErro;

	protected MapBiomasIntegrationException(String codigoErro, String mensagem) {
		super(mensagem);
		this.codigoErro = Objects.requireNonNull(codigoErro, "codigoErro");
	}

	protected MapBiomasIntegrationException(String codigoErro, String mensagem, Throwable causa) {
		super(mensagem, causa);
		this.codigoErro = Objects.requireNonNull(codigoErro, "codigoErro");
	}

	public String getCodigoErro() {
		return codigoErro;
	}
}
