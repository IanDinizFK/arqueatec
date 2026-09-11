package br.com.arqueatec.backend.exception;

/** Indica que a largura ou a altura excedeu 4096 pixels. */
public final class ImageDimensionsExceededException extends BusinessException {

	public ImageDimensionsExceededException() {
		super("IMAGE_DIMENSIONS_EXCEEDED", "As dimensões da imagem excedem o limite permitido.");
	}
}
