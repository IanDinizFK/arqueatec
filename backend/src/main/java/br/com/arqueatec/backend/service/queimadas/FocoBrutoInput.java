package br.com.arqueatec.backend.service.queimadas;

/** Dados brutos de um foco de queimada lido da fonte antes da validação e normalização. */
public record FocoBrutoInput(
		String idOrigem,
		String satelite,
		String dataHoraGmt,
		String estadoIbge,
		String municipioIbge,
		String estadoNome,
		String municipioNome,
		String bioma,
		String latitude,
		String longitude,
		String diasSemChuva,
		String precipitacao,
		String riscoFogo,
		String frp
) {
}
