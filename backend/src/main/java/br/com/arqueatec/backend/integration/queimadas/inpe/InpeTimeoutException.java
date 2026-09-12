package br.com.arqueatec.backend.integration.queimadas.inpe;

/** Timeout de rede durante comunicação ou leitura de dados do INPE. */
public class InpeTimeoutException extends InpeIntegrationException {
	public InpeTimeoutException(String mensagem) {
		super("TIMEOUT", mensagem);
	}

	public InpeTimeoutException(String mensagem, Throwable causa) {
		super("TIMEOUT", mensagem, causa);
	}
}
