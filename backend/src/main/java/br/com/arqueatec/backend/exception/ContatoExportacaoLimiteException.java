package br.com.arqueatec.backend.exception;

/** A exportação excede o limite de linhas; carrega apenas contagens, nunca dados dos solicitantes. */
public final class ContatoExportacaoLimiteException extends BusinessException {
	private final int limite;
	private final long encontrados;

	public ContatoExportacaoLimiteException(int limite, long encontrados) {
		super("EXPORT_LIMIT_EXCEEDED", "A exportação excede o limite de " + limite
				+ " contatos. Refine os filtros ou o período.");
		this.limite = limite;
		this.encontrados = encontrados;
	}

	public int getLimite() { return limite; }
	public long getEncontrados() { return encontrados; }
}
