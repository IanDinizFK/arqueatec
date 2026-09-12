package br.com.arqueatec.backend.integration.queimadas.inpe;

/** Indisponibilidade de serviço (HTTP 5xx, 404, etc.) retornado pelo INPE. */
public class InpeIndisponivelException extends InpeIntegrationException {
	public InpeIndisponivelException(String mensagem) {
		super("INPE_INDISPONIVEL", mensagem);
	}

	public InpeIndisponivelException(String mensagem, Throwable causa) {
		super("INPE_INDISPONIVEL", mensagem, causa);
	}
}
