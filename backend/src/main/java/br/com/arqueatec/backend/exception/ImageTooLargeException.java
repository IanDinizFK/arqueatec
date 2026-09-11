package br.com.arqueatec.backend.exception;

/** Indica que o arquivo de imagem excedeu o limite de 5 MiB. */
public final class ImageTooLargeException extends BusinessException {

	public ImageTooLargeException() {
		super("IMAGE_TOO_LARGE", "A imagem excede o limite permitido.");
	}
}
