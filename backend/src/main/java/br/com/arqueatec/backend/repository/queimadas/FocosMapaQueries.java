package br.com.arqueatec.backend.repository.queimadas;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import java.util.Objects;

/** Consultas nativas de agregação em grade geográfica para visualização cartográfica de focos. */
@Repository
public class FocosMapaQueries {

	private final JdbcTemplate jdbcTemplate;

	public FocosMapaQueries(JdbcTemplate jdbcTemplate) {
		this.jdbcTemplate = Objects.requireNonNull(jdbcTemplate, "jdbcTemplate");
	}

	public record CelulaGrade(
			BigDecimal latitude,
			BigDecimal longitude,
			long quantidade
	) {
	}

	/**
	 * Agrupa focos contidos na bounding box em células de grade determinadas pelo tamanho informado.
	 * Utiliza parâmetros vinculados JDBC para impedir qualquer injeção de SQL.
	 */
	public List<CelulaGrade> agruparEmGrade(
			BigDecimal minLat, BigDecimal maxLat,
			BigDecimal minLon, BigDecimal maxLon,
			Instant inicio, Instant fim,
			String estadoIbge,
			double tamanhoGrade,
			int limiteMaximo) {

		BigDecimal delta = BigDecimal.valueOf(tamanhoGrade);

		StringBuilder sql = new StringBuilder("""
				SELECT
				  ROUND(nu_latitude / ?, 4) * ? AS lat_grade,
				  ROUND(nu_longitude / ?, 4) * ? AS lon_grade,
				  COUNT(*) AS nu_focos
				FROM tb_queimadas_focos
				WHERE nu_latitude BETWEEN ? AND ?
				  AND nu_longitude BETWEEN ? AND ?
				  AND dt_deteccao_gmt >= ? AND dt_deteccao_gmt < ?
				""");

		java.util.List<Object> params = new java.util.ArrayList<>();
		params.add(delta);
		params.add(delta);
		params.add(delta);
		params.add(delta);
		params.add(minLat);
		params.add(maxLat);
		params.add(minLon);
		params.add(maxLon);
		params.add(Timestamp.from(inicio));
		params.add(Timestamp.from(fim));

		if (estadoIbge != null && !estadoIbge.isBlank()) {
			sql.append(" AND ek_estado_ibge = ?");
			params.add(estadoIbge.trim());
		}

		sql.append(" GROUP BY 1, 2 ORDER BY nu_focos DESC LIMIT ?");
		params.add(limiteMaximo);

		return jdbcTemplate.query(sql.toString(),
				(rs, rowNum) -> new CelulaGrade(
						rs.getBigDecimal("lat_grade").setScale(4, RoundingMode.HALF_UP),
						rs.getBigDecimal("lon_grade").setScale(4, RoundingMode.HALF_UP),
						rs.getLong("nu_focos")
				),
				params.toArray()
		);
	}
}
