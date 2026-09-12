package br.com.arqueatec.backend.service.queimadas;

import br.com.arqueatec.backend.domain.queimadas.FocoQueimada;
import br.com.arqueatec.backend.domain.queimadas.LoteQueimada;

import java.math.BigDecimal;
import java.time.Instant;

/** Foco de queimada normalizado, com chave de deduplicação e coordenadas exatas. */
public record FocoNormalizado(
		String idOrigem,
		String chaveDeduplicacao,
		Instant deteccaoGmt,
		String satelite,
		String estadoIbge,
		String municipioIbge,
		String estado,
		String municipio,
		String bioma,
		BigDecimal latitude,
		BigDecimal longitude,
		Integer diasSemChuva,
		BigDecimal precipitacao,
		BigDecimal riscoFogo,
		BigDecimal frp
) {
	/** Converte o foco normalizado para a entidade JPA vinculada a um lote. */
	public FocoQueimada paraEntidade(LoteQueimada lote, Long autorId) {
		return FocoQueimada.criar(lote, idOrigem, chaveDeduplicacao, deteccaoGmt, satelite,
				estadoIbge, municipioIbge, estado, municipio, bioma, latitude, longitude,
				diasSemChuva, precipitacao, riscoFogo, frp, autorId);
	}
}
