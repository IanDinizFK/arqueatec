package br.com.arqueatec.backend.integration.queimadas.inpe;

/** Exceção base de integrações com o serviço de dados do INPE. */
public class InpeIntegrationException extends RuntimeException {
	private final String codigoErro;

	public InpeIntegrationException(String codigoErro, String mensagem) {
		super(mensagem);
		this.codigoErro = codigoErro;
	}

	public InpeIntegrationException(String codigoErro, String mensagem, Throwable causa) {
		super(mensagem, causa);
		this.codigoErro = codigoErro;
	}

	public String getCodigoErro() {
		return codigoErro;
	}
}
