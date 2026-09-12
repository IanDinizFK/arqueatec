package br.com.arqueatec.backend.integration.queimadas.mapbiomas;

/** Indisponibilidade temporária ou resposta HTTP de erro do serviço MapBiomas. */
public class MapBiomasIndisponivelException extends MapBiomasIntegrationException {
	public MapBiomasIndisponivelException(String mensagem) {
		super("INDISPONIVEL", mensagem);
	}

	public MapBiomasIndisponivelException(String mensagem, Throwable causa) {
		super("INDISPONIVEL", mensagem, causa);
	}
}
