package br.com.arqueatec.backend.integration.queimadas.inpe;

/** O fluxo ou arquivo foi interrompido abruptamente antes de sua conclusão esperada. */
public class InpeArquivoTruncadoException extends InpeIntegrationException {
	public InpeArquivoTruncadoException(String mensagem) {
		super("ARQUIVO_TRUNCADO", mensagem);
	}

	public InpeArquivoTruncadoException(String mensagem, Throwable causa) {
		super("ARQUIVO_TRUNCADO", mensagem, causa);
	}
}
