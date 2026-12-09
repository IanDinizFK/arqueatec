package br.com.arqueatec.backend.web.dto.queimadas;

import com.fasterxml.jackson.annotation.JsonProperty;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

/**
 * Resposta GeoJSON RFC 7946 para visualização de detecções e agrupamentos de focos.
 * Limite contratual de até 2.000 features e sem exposição de chaves internas (AC-007).
 */
public record FocosGeoJsonResponse(
		/* RFC 7946 exige o membro "type" ("FeatureCollection"); o nome Java segue o padrão PT-BR. */
		@JsonProperty("type") String tipo,
		long totalFocos,
		boolean agrupado,
		List<FeatureItem> features
) {
	public static final String TIPO_COLLECTION = "FeatureCollection";

	public record FeatureItem(
			String type,
			GeometryItem geometry,
			PropertiesItem properties
	) {
		public static FeatureItem dePonto(BigDecimal lon, BigDecimal lat, Long id, String idOrigem,
				String satelite, Instant instanteGmt, String municipioIbge, String estadoIbge) {
			return new FeatureItem(
					"Feature",
					new GeometryItem("Point", List.of(lon, lat)),
					new PropertiesItem("PONTO", null, id, idOrigem, satelite, instanteGmt, municipioIbge, estadoIbge)
			);
		}

		public static FeatureItem deAgrupamento(BigDecimal lon, BigDecimal lat, long quantidade) {
			return new FeatureItem(
					"Feature",
					new GeometryItem("Point", List.of(lon, lat)),
					new PropertiesItem("AGRUPAMENTO", quantidade, null, null, null, null, null, null)
			);
		}
	}

	public record GeometryItem(
			String type,
			List<BigDecimal> coordinates
	) {
	}

	public record PropertiesItem(
			String tipo,
			Long quantidade,
			Long id,
			String idOrigem,
			String satelite,
			Instant instanteGmt,
			String municipioIbge,
			String estadoIbge
	) {
	}
}
