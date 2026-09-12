package br.com.arqueatec.backend.integration.queimadas.inpe;

import br.com.arqueatec.backend.service.queimadas.FocoBrutoInput;

import java.math.BigDecimal;
import java.time.Instant;

/** Registro tipado de foco bruto conforme emitido no CSV do INPE. */
public record InpeFocoRecord(
		String id,
		BigDecimal latitude,
		BigDecimal longitude,
		Instant dataHoraGmt,
		String satelite,
		String municipioNome,
		String estadoNome,
		String paisNome,
		String municipioIbge,
		String estadoIbge,
		Integer diasSemChuva,
		BigDecimal precipitacao,
		BigDecimal riscoFogo,
		String bioma,
		BigDecimal frp
) {
	/** Converte o registro do INPE para o modelo de entrada do normalizador. */
	public FocoBrutoInput paraFocoBrutoInput() {
		return new FocoBrutoInput(
				id,
				satelite,
				dataHoraGmt != null ? dataHoraGmt.toString() : null,
				estadoIbge,
				municipioIbge,
				estadoNome,
				municipioNome,
				bioma,
				latitude != null ? latitude.toPlainString() : null,
				longitude != null ? longitude.toPlainString() : null,
				diasSemChuva != null ? diasSemChuva.toString() : null,
				precipitacao != null ? precipitacao.toPlainString() : null,
				riscoFogo != null ? riscoFogo.toPlainString() : null,
				frp != null ? frp.toPlainString() : null
		);
	}
}
