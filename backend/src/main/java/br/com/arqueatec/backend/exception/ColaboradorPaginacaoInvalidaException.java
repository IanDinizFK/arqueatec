package br.com.arqueatec.backend.exception;

/** Indica parâmetros de página ou ordenação fora do contrato da API de colaboradores. */
public final class ColaboradorPaginacaoInvalidaException extends BusinessException {

	public ColaboradorPaginacaoInvalidaException() {
		super("COLABORADOR_PAGINATION_INVALID", "Os parâmetros de paginação ou ordenação são inválidos.");
	}
}
