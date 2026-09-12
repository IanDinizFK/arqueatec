package br.com.arqueatec.backend.integration.queimadas.mapbiomas;

/** Esquema ou conteúdo de resposta incompatível com o esperado na API do MapBiomas. */
public class MapBiomasSchemaInvalidoException extends MapBiomasIntegrationException {
	public MapBiomasSchemaInvalidoException(String mensagem) {
		super("SCHEMA_INVALIDO", mensagem);
	}

	public MapBiomasSchemaInvalidoException(String mensagem, Throwable causa) {
		super("SCHEMA_INVALIDO", mensagem, causa);
	}
}
