package br.com.arqueatec.backend.exception;

/** Indica que o conteúdo não possui um formato de imagem aceito pela aplicação. */
public final class ImageTypeUnsupportedException extends BusinessException {

	public ImageTypeUnsupportedException() {
		super("IMAGE_TYPE_UNSUPPORTED", "O formato da imagem não é suportado.");
	}
}
