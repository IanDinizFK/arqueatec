package br.com.arqueatec.backend.exception;

/** Indica que a referência de imagem não pode ser usada no estado atual do recurso. */
public final class ColaboradorImagemConflitoException extends ConflictException {

	public ColaboradorImagemConflitoException() {
		super("COLABORADOR_IMAGE_CONFLICT",
				"A imagem não pode ser associada ao colaborador no estado atual.");
	}
}
