package br.com.arqueatec.backend.integration.queimadas.inpe;

/** Incompatibilidade no cabeçalho ou nas colunas esperadas do arquivo CSV do INPE. */
public class InpeSchemaInvalidoException extends InpeIntegrationException {
	public InpeSchemaInvalidoException(String mensagem) {
		super("SCHEMA_INVALIDO", mensagem);
	}

	public InpeSchemaInvalidoException(String mensagem, Throwable causa) {
		super("SCHEMA_INVALIDO", mensagem, causa);
	}
}
