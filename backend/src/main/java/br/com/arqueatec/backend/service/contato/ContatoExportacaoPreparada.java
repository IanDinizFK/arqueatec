package br.com.arqueatec.backend.service.contato;

import java.util.UUID;

/** Exportação já autorizada, registrada e auditada, pronta para ser transmitida. */
public record ContatoExportacaoPreparada(UUID exportacaoId, long total, String nomeArquivo, FiltroContato filtro) { }
