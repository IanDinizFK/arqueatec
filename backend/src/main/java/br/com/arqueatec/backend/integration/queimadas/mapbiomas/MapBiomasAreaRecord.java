package br.com.arqueatec.backend.integration.queimadas.mapbiomas;

import br.com.arqueatec.backend.domain.queimadas.TipoTerritorio;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Objects;

/** Registro de área queimada mensal obtido da API do MapBiomas Monitor do Fogo. */
public record MapBiomasAreaRecord(
		TipoTerritorio tipoTerritorio,
		String territorioIbge,
		LocalDate competencia,
		BigDecimal areaHectares
) {
	public MapBiomasAreaRecord {
		Objects.requireNonNull(tipoTerritorio, "tipoTerritorio");
		Objects.requireNonNull(territorioIbge, "territorioIbge");
		Objects.requireNonNull(competencia, "competencia");
		Objects.requireNonNull(areaHectares, "areaHectares");

		territorioIbge = tipoTerritorio.validarENormalizarCodigo(territorioIbge);

		if (competencia.getDayOfMonth() != 1) {
			throw new IllegalArgumentException("Competência mensal deve ser o primeiro dia do mês: " + competencia);
		}
		if (areaHectares.compareTo(BigDecimal.ZERO) < 0) {
			throw new IllegalArgumentException("Área em hectares não pode ser negativa: " + areaHectares);
		}
	}
}
