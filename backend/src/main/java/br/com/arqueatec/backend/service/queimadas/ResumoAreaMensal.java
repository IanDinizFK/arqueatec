package br.com.arqueatec.backend.service.queimadas;

import java.math.BigDecimal;
import java.time.LocalDate;

/** Resumo consolidado de área queimada mensal em hectares para uma janela temporal. */
public record ResumoAreaMensal(
		BigDecimal hectares,
		LocalDate inicio,
		LocalDate fim,
		Long mesesContidos,
		String fonte,
		String motivoIndisponibilidade
) {
	public static ResumoAreaMensal disponivel(BigDecimal hectares, LocalDate inicio, LocalDate fim,
			long mesesContidos, String fonte) {
		return new ResumoAreaMensal(hectares, inicio, fim, mesesContidos, fonte, null);
	}

	public static ResumoAreaMensal indisponivel(String motivo) {
		return new ResumoAreaMensal(null, null, null, 0L, "MapBiomas", motivo);
	}

	public boolean isDisponivel() {
		return hectares != null;
	}
}
