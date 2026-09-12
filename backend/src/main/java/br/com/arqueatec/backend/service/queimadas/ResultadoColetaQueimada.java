package br.com.arqueatec.backend.service.queimadas;

import br.com.arqueatec.backend.domain.queimadas.StatusLoteQueimada;

import java.time.LocalDate;

/** Sumário do resultado de uma coleta e tentativa de publicação de lote. */
public record ResultadoColetaQueimada(
		Long loteId,
		String codigoFonte,
		LocalDate competenciaInicio,
		LocalDate competenciaFim,
		StatusLoteQueimada status,
		long recebidos,
		long aceitos,
		long deduplicados,
		long rejeitados,
		String codigoErro,
		String erroResumido,
		boolean publicado
) {
	public static ResultadoColetaQueimada sucesso(Long loteId, String codigoFonte, LocalDate competencia,
			long recebidos, long aceitos, long deduplicados) {
		return new ResultadoColetaQueimada(loteId, codigoFonte, competencia, competencia,
				StatusLoteQueimada.PUBLICADO, recebidos, aceitos, deduplicados, 0, null, null, true);
	}

	public static ResultadoColetaQueimada rejeitado(Long loteId, String codigoFonte, LocalDate competencia,
			long recebidos, long rejeitados, String codigoErro, String erroResumido) {
		return new ResultadoColetaQueimada(loteId, codigoFonte, competencia, competencia,
				StatusLoteQueimada.REJEITADO, recebidos, 0, 0, rejeitados, codigoErro, erroResumido, false);
	}

	public static ResultadoColetaQueimada ignoradoIdempotente(Long loteId, String codigoFonte, LocalDate competencia) {
		return new ResultadoColetaQueimada(loteId, codigoFonte, competencia, competencia,
				StatusLoteQueimada.PUBLICADO, 0, 0, 0, 0, null, "Lote já publicado anteriormente (idempotente)", false);
	}
}
