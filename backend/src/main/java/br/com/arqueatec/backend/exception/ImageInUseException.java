package br.com.arqueatec.backend.exception;

/** Indica que a imagem ainda está vinculada a conteúdo ativo. */
public final class ImageInUseException extends ConflictException {

	public ImageInUseException() {
		super("IMAGE_IN_USE", "A imagem está vinculada a conteúdo ativo.");
	}
}
