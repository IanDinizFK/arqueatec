package br.com.arqueatec.backend.integration.queimadas.mapbiomas;

/** Timeout de rede durante comunicação com a API do MapBiomas. */
public class MapBiomasTimeoutException extends MapBiomasIntegrationException {
	public MapBiomasTimeoutException(String mensagem) {
		super("TIMEOUT", mensagem);
	}

	public MapBiomasTimeoutException(String mensagem, Throwable causa) {
		super("TIMEOUT", mensagem, causa);
	}
}
