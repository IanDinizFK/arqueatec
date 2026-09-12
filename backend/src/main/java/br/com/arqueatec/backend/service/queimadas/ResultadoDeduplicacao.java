package br.com.arqueatec.backend.service.queimadas;

import java.util.List;

/** Resultado da etapa de deduplicação exata de um lote de focos. */
public record ResultadoDeduplicacao(
		List<FocoNormalizado> focosAceitos,
		long totalRecebidos,
		long totalAceitos,
		long totalDeduplicados
) {
}
