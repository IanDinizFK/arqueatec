package br.com.arqueatec.backend.exception;

/** Indica que o gate de autorização ou os campos mínimos de publicação não foi atendido. */
public final class ColaboradorPublicacaoInvalidaException extends BusinessException {

	public ColaboradorPublicacaoInvalidaException() {
		super("COLABORADOR_PUBLICATION_INVALID",
				"A publicação exige nome, função, imagem, texto alternativo e autorização positiva.");
	}
}
