package br.com.arqueatec.backend.exception;

/** Indica que não há nenhum retrato válido publicado para atendimento das consultas de queimadas. */
public class QueimadasDataUnavailableException extends BusinessException {
	public QueimadasDataUnavailableException(String message) {
		super("QUEIMADAS_DATA_UNAVAILABLE", message);
	}
}
