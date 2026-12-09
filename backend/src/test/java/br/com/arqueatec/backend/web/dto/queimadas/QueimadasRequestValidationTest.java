package br.com.arqueatec.backend.web.dto.queimadas;

import br.com.arqueatec.backend.domain.queimadas.TipoTerritorio;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import java.math.BigDecimal;
import java.time.LocalDate;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class QueimadasRequestValidationTest {

	@ParameterizedTest
	@ValueSource(ints = {1, 30, 90, 180, 365})
	void deveAceitarJanelasValidas(int janela) {
		assertThat(QueimadasRequestValidation.validarJanelaDias(janela)).isEqualTo(janela);
	}

	@ParameterizedTest
	@ValueSource(ints = {0, 7, 15, 60, 400})
	void deveRejeitarJanelasInvalidas(int janela) {
		assertThatThrownBy(() -> QueimadasRequestValidation.validarJanelaDias(janela))
				.isInstanceOf(IllegalArgumentException.class)
				.hasMessageContaining("janelaDias inválida");
	}

	@Test
	void deveResolverPeriodoPersonalizadoInclusivoDentroDaCoberturaAnual() {
		var periodo = QueimadasRequestValidation.resolverPeriodo(
				30, LocalDate.parse("2026-08-01"), LocalDate.parse("2026-08-31"), LocalDate.parse("2026-09-10"));

		assertThat(periodo.inicio()).isEqualTo(LocalDate.parse("2026-08-01"));
		assertThat(periodo.fim()).isEqualTo(LocalDate.parse("2026-08-31"));
		assertThat(periodo.dias()).isEqualTo(31);
		assertThat(periodo.personalizado()).isTrue();
	}

	@Test
	void deveRejeitarPeriodoPersonalizadoParcialFuturoInvertidoOuForaDaCobertura() {
		LocalDate competencia = LocalDate.parse("2026-09-10");
		assertThatThrownBy(() -> QueimadasRequestValidation.resolverPeriodo(30, LocalDate.parse("2026-08-01"), null, competencia))
				.isInstanceOf(IllegalArgumentException.class).hasMessageContaining("em conjunto");
		assertThatThrownBy(() -> QueimadasRequestValidation.resolverPeriodo(30, LocalDate.parse("2026-09-01"), LocalDate.parse("2026-08-01"), competencia))
				.isInstanceOf(IllegalArgumentException.class).hasMessageContaining("posterior");
		assertThatThrownBy(() -> QueimadasRequestValidation.resolverPeriodo(30, LocalDate.parse("2026-09-01"), LocalDate.parse("2026-09-11"), competencia))
				.isInstanceOf(IllegalArgumentException.class).hasMessageContaining("última competência");
		assertThatThrownBy(() -> QueimadasRequestValidation.resolverPeriodo(30, LocalDate.parse("2025-09-09"), LocalDate.parse("2026-09-09"), competencia))
				.isInstanceOf(IllegalArgumentException.class).hasMessageContaining("máximo 365 dias");
	}

	@Test
	void deveValidarTipoTerritorio() {
		assertThat(QueimadasRequestValidation.validarTipoTerritorio("BRASIL")).isEqualTo(TipoTerritorio.BRASIL);
		assertThat(QueimadasRequestValidation.validarTipoTerritorio("estado")).isEqualTo(TipoTerritorio.ESTADO);
		assertThat(QueimadasRequestValidation.validarTipoTerritorio("MUNICIPIO")).isEqualTo(TipoTerritorio.MUNICIPIO);

		assertThatThrownBy(() -> QueimadasRequestValidation.validarTipoTerritorio("REGIAO"))
				.isInstanceOf(IllegalArgumentException.class);
	}

	@Test
	void deveValidarTerritorioId() {
		assertThat(QueimadasRequestValidation.validarTerritorioId(TipoTerritorio.BRASIL, null)).isEqualTo("BR");
		assertThat(QueimadasRequestValidation.validarTerritorioId(TipoTerritorio.BRASIL, "")).isEqualTo("BR");
		assertThat(QueimadasRequestValidation.validarTerritorioId(TipoTerritorio.BRASIL, "BR")).isEqualTo("BR");

		assertThat(QueimadasRequestValidation.validarTerritorioId(TipoTerritorio.ESTADO, "25")).isEqualTo("25");
		assertThatThrownBy(() -> QueimadasRequestValidation.validarTerritorioId(TipoTerritorio.ESTADO, "2507507"))
				.isInstanceOf(IllegalArgumentException.class);
		assertThatThrownBy(() -> QueimadasRequestValidation.validarTerritorioId(TipoTerritorio.ESTADO, "PB"))
				.isInstanceOf(IllegalArgumentException.class);

		assertThat(QueimadasRequestValidation.validarTerritorioId(TipoTerritorio.MUNICIPIO, "2507507")).isEqualTo("2507507");
		assertThatThrownBy(() -> QueimadasRequestValidation.validarTerritorioId(TipoTerritorio.MUNICIPIO, "25"))
				.isInstanceOf(IllegalArgumentException.class);
	}

	@Test
	void deveValidarZoom() {
		assertThat(QueimadasRequestValidation.validarZoom(0)).isEqualTo(0);
		assertThat(QueimadasRequestValidation.validarZoom(7)).isEqualTo(7);
		assertThat(QueimadasRequestValidation.validarZoom(14)).isEqualTo(14);

		assertThatThrownBy(() -> QueimadasRequestValidation.validarZoom(-1))
				.isInstanceOf(IllegalArgumentException.class);
		assertThatThrownBy(() -> QueimadasRequestValidation.validarZoom(15))
				.isInstanceOf(IllegalArgumentException.class);
	}

	@Test
	void deveValidarBboxCorreta() {
		QueimadasRequestValidation.BoundingBox bbox =
				QueimadasRequestValidation.validarBbox("-38.9,-8.4,-34.7,-6.0");

		assertThat(bbox.minLon()).isEqualByComparingTo(new BigDecimal("-38.9"));
		assertThat(bbox.minLat()).isEqualByComparingTo(new BigDecimal("-8.4"));
		assertThat(bbox.maxLon()).isEqualByComparingTo(new BigDecimal("-34.7"));
		assertThat(bbox.maxLat()).isEqualByComparingTo(new BigDecimal("-6.0"));
	}

	@Test
	void deveRejeitarBboxInvertidaOuInvalida() {
		// minLon > maxLon
		assertThatThrownBy(() -> QueimadasRequestValidation.validarBbox("-34.7,-8.4,-38.9,-6.0"))
				.isInstanceOf(IllegalArgumentException.class)
				.hasMessageContaining("minLon deve ser estritamente menor que maxLon");

		// minLat > maxLat
		assertThatThrownBy(() -> QueimadasRequestValidation.validarBbox("-38.9,-6.0,-34.7,-8.4"))
				.isInstanceOf(IllegalArgumentException.class)
				.hasMessageContaining("minLat deve ser estritamente menor que maxLat");

		// formato incorreto
		assertThatThrownBy(() -> QueimadasRequestValidation.validarBbox("-38.9,-8.4"))
				.isInstanceOf(IllegalArgumentException.class);
	}
}
