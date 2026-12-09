package br.com.arqueatec.backend.web.dto.queimadas;

import br.com.arqueatec.backend.domain.queimadas.TipoTerritorio;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.Locale;
import java.util.Set;

/**
 * Validações canônicas e fechadas para parâmetros das rotas públicas de queimadas.
 * Garante rejeição imediata de valores malformados, NaN, infinitos e códigos fora da allowlist.
 */
public final class QueimadasRequestValidation {

	public static final Set<Integer> JANELAS_VALIDAS = Set.of(1, 30, 90, 180, 365);
	public static final int MAX_ZOOM = 14;
	public static final int MAX_DIAS_PERIODO = 365;

	private QueimadasRequestValidation() {
	}

	public record BoundingBox(
			BigDecimal minLon,
			BigDecimal minLat,
			BigDecimal maxLon,
			BigDecimal maxLat
	) {
		public BoundingBox {
			if (minLon == null || minLat == null || maxLon == null || maxLat == null) {
				throw new IllegalArgumentException("Coordenadas da bounding box não podem ser nulas");
			}
			if (minLon.compareTo(new BigDecimal("-180")) < 0 || maxLon.compareTo(new BigDecimal("180")) > 0) {
				throw new IllegalArgumentException("Longitudes devem estar entre -180 e 180 graus");
			}
			if (minLat.compareTo(new BigDecimal("-90")) < 0 || maxLat.compareTo(new BigDecimal("90")) > 0) {
				throw new IllegalArgumentException("Latitudes devem estar entre -90 e 90 graus");
			}
			if (minLon.compareTo(maxLon) >= 0) {
				throw new IllegalArgumentException("minLon deve ser estritamente menor que maxLon");
			}
			if (minLat.compareTo(maxLat) >= 0) {
				throw new IllegalArgumentException("minLat deve ser estritamente menor que maxLat");
			}
		}
	}

	public record PeriodoConsulta(LocalDate inicio, LocalDate fim, int dias, boolean personalizado) {
	}

	public static int validarJanelaDias(Integer janelaDias) {
		if (janelaDias == null || !JANELAS_VALIDAS.contains(janelaDias)) {
			throw new IllegalArgumentException("janelaDias inválida. Valores aceitos: 1, 30, 90, 180, 365");
		}
		return janelaDias;
	}

	public static PeriodoConsulta resolverPeriodo(Integer janelaDias, LocalDate dataInicio,
			LocalDate dataFim, LocalDate ultimaCompetencia) {
		if (ultimaCompetencia == null) {
			throw new IllegalArgumentException("Última competência publicada é obrigatória");
		}
		if (dataInicio == null && dataFim == null) {
			int dias = validarJanelaDias(janelaDias);
			return new PeriodoConsulta(ultimaCompetencia.minusDays(dias - 1L), ultimaCompetencia, dias, false);
		}
		if (dataInicio == null || dataFim == null) {
			throw new IllegalArgumentException("dataInicio e dataFim devem ser informadas em conjunto");
		}
		if (dataInicio.isAfter(dataFim)) {
			throw new IllegalArgumentException("dataInicio não pode ser posterior a dataFim");
		}
		long dias = ChronoUnit.DAYS.between(dataInicio, dataFim) + 1L;
		if (dias > MAX_DIAS_PERIODO) {
			throw new IllegalArgumentException("O período personalizado deve ter no máximo 365 dias");
		}
		if (dataFim.isAfter(ultimaCompetencia)) {
			throw new IllegalArgumentException("dataFim não pode ser posterior à última competência publicada: " + ultimaCompetencia);
		}
		LocalDate limiteInicio = ultimaCompetencia.minusDays(MAX_DIAS_PERIODO - 1L);
		if (dataInicio.isBefore(limiteInicio)) {
			throw new IllegalArgumentException("dataInicio não pode ser anterior ao limite disponível: " + limiteInicio);
		}
		return new PeriodoConsulta(dataInicio, dataFim, Math.toIntExact(dias), true);
	}

	public static TipoTerritorio validarTipoTerritorio(String tipo) {
		if (tipo == null || tipo.isBlank()) {
			throw new IllegalArgumentException("tipo territorial é obrigatório");
		}
		try {
			return TipoTerritorio.valueOf(tipo.trim().toUpperCase(Locale.ROOT));
		} catch (IllegalArgumentException e) {
			throw new IllegalArgumentException("tipo territorial inválido. Valores aceitos: BRASIL, ESTADO, MUNICIPIO");
		}
	}

	public static String validarTerritorioId(TipoTerritorio tipo, String territorioId) {
		if (tipo == TipoTerritorio.BRASIL) {
			if (territorioId == null || territorioId.isBlank() || "BR".equalsIgnoreCase(territorioId.trim())) {
				return "BR";
			}
			throw new IllegalArgumentException("territorioId deve ser omitido ou 'BR' para o tipo BRASIL");
		}

		if (territorioId == null || territorioId.isBlank()) {
			throw new IllegalArgumentException("territorioId é obrigatório para tipo " + tipo);
		}

		String limpo = territorioId.trim();
		if (tipo == TipoTerritorio.ESTADO) {
			if (!limpo.matches("^\\d{2}$")) {
				throw new IllegalArgumentException("territorioId de ESTADO deve conter exatamente 2 dígitos numéricos IBGE: " + limpo);
			}
			return limpo;
		}

		if (tipo == TipoTerritorio.MUNICIPIO) {
			if (!limpo.matches("^\\d{7}$")) {
				throw new IllegalArgumentException("territorioId de MUNICIPIO deve conter exatamente 7 dígitos numéricos IBGE: " + limpo);
			}
			return limpo;
		}

		throw new IllegalArgumentException("Tipo de território desconhecido: " + tipo);
	}

	public static int validarZoom(Integer zoom) {
		if (zoom == null || zoom < 0 || zoom > MAX_ZOOM) {
			throw new IllegalArgumentException("zoom deve ser um inteiro entre 0 e " + MAX_ZOOM);
		}
		return zoom;
	}

	public static BoundingBox validarBbox(String bbox) {
		if (bbox == null || bbox.isBlank()) {
			return new BoundingBox(
					new BigDecimal("-74.0"),
					new BigDecimal("-34.0"),
					new BigDecimal("-34.0"),
					new BigDecimal("6.0")
			);
		}
		String[] partes = bbox.split(",");
		if (partes.length != 4) {
			throw new IllegalArgumentException("bbox deve conter exatamente 4 valores separados por vírgula (minLon,minLat,maxLon,maxLat)");
		}
		try {
			BigDecimal minLon = new BigDecimal(partes[0].trim());
			BigDecimal minLat = new BigDecimal(partes[1].trim());
			BigDecimal maxLon = new BigDecimal(partes[2].trim());
			BigDecimal maxLat = new BigDecimal(partes[3].trim());
			return new BoundingBox(minLon, minLat, maxLon, maxLat);
		} catch (NumberFormatException e) {
			throw new IllegalArgumentException("Valores numéricos inválidos na bbox: " + bbox, e);
		}
	}
}
