package br.com.arqueatec.backend.exception;

/** Indica que o território IBGE solicitado não foi encontrado no sistema. */
public class QueimadasTerritorioNotFoundException extends ResourceNotFoundException {
	public QueimadasTerritorioNotFoundException(String message) {
		super("TERRITORIO_NOT_FOUND", message, true);
	}

	public QueimadasTerritorioNotFoundException(String tipo, String codigo) {
		super("TERRITORIO_NOT_FOUND", "Território (" + tipo + ") com código " + codigo + " não encontrado.", true);
	}
}
