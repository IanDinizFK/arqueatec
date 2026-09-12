package br.com.arqueatec.backend.repository.queimadas;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import java.util.Objects;

/** Consultas nativas de agregação agregando focos brutos por dia e recorte territorial. */
@Repository
public class AgregacaoQueimadaQueries {

	private final JdbcTemplate jdbcTemplate;

	public AgregacaoQueimadaQueries(JdbcTemplate jdbcTemplate) {
		this.jdbcTemplate = Objects.requireNonNull(jdbcTemplate, "jdbcTemplate");
	}

	public record MetricasFocosAgregadas(
			String territorioIbge,
			long focos,
			BigDecimal somaRisco,
			long amostrasRisco,
			BigDecimal somaFrp,
			long amostrasFrp,
			BigDecimal somaPrecipitacao,
			long amostrasPrecipitacao,
			long somaDiasSemChuva,
			long amostrasDiasSemChuva
	) {
	}

	private static final RowMapper<MetricasFocosAgregadas> ROW_MAPPER = new RowMapper<>() {
		@Override
		public MetricasFocosAgregadas mapRow(ResultSet rs, int rowNum) throws SQLException {
			return new MetricasFocosAgregadas(
					rs.getString("territorio"),
					rs.getLong("nu_focos"),
					rs.getBigDecimal("soma_risco"),
					rs.getLong("amostras_risco"),
					rs.getBigDecimal("soma_frp"),
					rs.getLong("amostras_frp"),
					rs.getBigDecimal("soma_precipitacao"),
					rs.getLong("amostras_precipitacao"),
					rs.getLong("soma_dias"),
					rs.getLong("amostras_dias")
			);
		}
	};

	/** Calcula agregados municipais para o intervalo de instantes fornecido. */
	public List<MetricasFocosAgregadas> agregarMunicipiosNoIntervalo(Instant inicioGmt, Instant fimGmt) {
		String sql = """
				SELECT
				  ek_municipio_ibge AS territorio,
				  COUNT(*) AS nu_focos,
				  COALESCE(SUM(nu_risco_fogo), 0) AS soma_risco,
				  COUNT(nu_risco_fogo) AS amostras_risco,
				  COALESCE(SUM(nu_frp), 0) AS soma_frp,
				  COUNT(nu_frp) AS amostras_frp,
				  COALESCE(SUM(nu_precipitacao), 0) AS soma_precipitacao,
				  COUNT(nu_precipitacao) AS amostras_precipitacao,
				  COALESCE(SUM(nu_dias_sem_chuva), 0) AS soma_dias,
				  COUNT(nu_dias_sem_chuva) AS amostras_dias
				FROM tb_queimadas_focos
				WHERE dt_deteccao_gmt >= ? AND dt_deteccao_gmt < ?
				GROUP BY ek_municipio_ibge
				""";
		return jdbcTemplate.query(sql, ROW_MAPPER, Timestamp.from(inicioGmt), Timestamp.from(fimGmt));
	}

	/** Calcula agregados estaduais para o intervalo de instantes fornecido. */
	public List<MetricasFocosAgregadas> agregarEstadosNoIntervalo(Instant inicioGmt, Instant fimGmt) {
		String sql = """
				SELECT
				  ek_estado_ibge AS territorio,
				  COUNT(*) AS nu_focos,
				  COALESCE(SUM(nu_risco_fogo), 0) AS soma_risco,
				  COUNT(nu_risco_fogo) AS amostras_risco,
				  COALESCE(SUM(nu_frp), 0) AS soma_frp,
				  COUNT(nu_frp) AS amostras_frp,
				  COALESCE(SUM(nu_precipitacao), 0) AS soma_precipitacao,
				  COUNT(nu_precipitacao) AS amostras_precipitacao,
				  COALESCE(SUM(nu_dias_sem_chuva), 0) AS soma_dias,
				  COUNT(nu_dias_sem_chuva) AS amostras_dias
				FROM tb_queimadas_focos
				WHERE dt_deteccao_gmt >= ? AND dt_deteccao_gmt < ?
				GROUP BY ek_estado_ibge
				""";
		return jdbcTemplate.query(sql, ROW_MAPPER, Timestamp.from(inicioGmt), Timestamp.from(fimGmt));
	}

	/** Calcula o agregado nacional para o intervalo de instantes fornecido. */
	public MetricasFocosAgregadas agregarBrasilNoIntervalo(Instant inicioGmt, Instant fimGmt) {
		String sql = """
				SELECT
				  'BR' AS territorio,
				  COUNT(*) AS nu_focos,
				  COALESCE(SUM(nu_risco_fogo), 0) AS soma_risco,
				  COUNT(nu_risco_fogo) AS amostras_risco,
				  COALESCE(SUM(nu_frp), 0) AS soma_frp,
				  COUNT(nu_frp) AS amostras_frp,
				  COALESCE(SUM(nu_precipitacao), 0) AS soma_precipitacao,
				  COUNT(nu_precipitacao) AS amostras_precipitacao,
				  COALESCE(SUM(nu_dias_sem_chuva), 0) AS soma_dias,
				  COUNT(nu_dias_sem_chuva) AS amostras_dias
				FROM tb_queimadas_focos
				WHERE dt_deteccao_gmt >= ? AND dt_deteccao_gmt < ?
				""";
		List<MetricasFocosAgregadas> lista = jdbcTemplate.query(sql, ROW_MAPPER, Timestamp.from(inicioGmt), Timestamp.from(fimGmt));
		if (lista.isEmpty()) {
			return new MetricasFocosAgregadas("BR", 0, BigDecimal.ZERO, 0, BigDecimal.ZERO, 0, BigDecimal.ZERO, 0, 0, 0);
		}
		return lista.get(0);
	}
}
