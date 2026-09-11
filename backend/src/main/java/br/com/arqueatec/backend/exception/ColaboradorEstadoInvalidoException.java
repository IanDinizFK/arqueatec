package br.com.arqueatec.backend.exception;

/** Indica transição ou estado editorial incompatível com a operação solicitada. */
public final class ColaboradorEstadoInvalidoException extends BusinessException {

	public ColaboradorEstadoInvalidoException() {
		super("COLABORADOR_STATE_INVALID", "O estado editorial informado não é válido para esta operação.");
	}
}
