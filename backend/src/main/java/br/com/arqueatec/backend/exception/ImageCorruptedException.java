package br.com.arqueatec.backend.exception;

/** Indica que o arquivo não pôde ser decodificado como uma imagem íntegra. */
public final class ImageCorruptedException extends BusinessException {

	public ImageCorruptedException() {
		super("IMAGE_CORRUPTED", "O arquivo de imagem está corrompido ou é inválido.");
	}

	public ImageCorruptedException(Throwable cause) {
		this();
		initCause(cause);
	}
}
