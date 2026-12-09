package br.com.arqueatec.backend.domain.auditoria;

/** Operações administrativas auditáveis de baixa cardinalidade. */
public enum AcaoAuditoria {
	CRIAR, ATUALIZAR, PUBLICAR, DESPUBLICAR, REMOVER, ALTERAR_STATUS, REPROCESSAR, EXPORTAR
}
