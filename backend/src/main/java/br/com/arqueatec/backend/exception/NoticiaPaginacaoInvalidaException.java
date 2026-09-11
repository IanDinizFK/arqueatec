package br.com.arqueatec.backend.exception;

/** Indica parâmetros de página ou ordenação fora do contrato público da API. */
public final class NoticiaPaginacaoInvalidaException extends BusinessException {

	public NoticiaPaginacaoInvalidaException() {
		super("NOTICIA_PAGINATION_INVALID", "Os parâmetros de paginação ou ordenação são inválidos.");
	}
}
