package br.com.arqueatec.backend.exception;

/** Indica que o tile MVT solicitado não existe no índice de geometrias. */
public class QueimadasTileNotFoundException extends ResourceNotFoundException {
	public QueimadasTileNotFoundException(String message) {
		super("TILE_NOT_FOUND", message, true);
	}

	public QueimadasTileNotFoundException(int z, int x, int y) {
		super("TILE_NOT_FOUND", "Tile MVT " + z + "/" + x + "/" + y + " não encontrado.", true);
	}
}
