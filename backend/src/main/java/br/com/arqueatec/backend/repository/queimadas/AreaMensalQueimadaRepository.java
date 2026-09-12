package br.com.arqueatec.backend.repository.queimadas;

import br.com.arqueatec.backend.domain.queimadas.AreaMensalQueimada;
import br.com.arqueatec.backend.domain.queimadas.TipoTerritorio;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

/** Consultas de área mensal queimada em hectares persistida a partir do MapBiomas. */
public interface AreaMensalQueimadaRepository extends JpaRepository<AreaMensalQueimada, Long> {

	/** Busca registro de área mensal por recorte territorial e competência exata. */
	Optional<AreaMensalQueimada> findByTipoTerritorioAndTerritorioIbgeAndCompetencia(
			TipoTerritorio tipoTerritorio, String territorioIbge, LocalDate competencia);

	/** Lista áreas mensais de um território em uma faixa de competências. */
	List<AreaMensalQueimada> findByTipoTerritorioAndTerritorioIbgeAndCompetenciaBetweenOrderByCompetenciaDesc(
			TipoTerritorio tipoTerritorio, String territorioIbge, LocalDate inicio, LocalDate fim);

	/** Projeção consolidada de hectares e cobertura de meses no período. */
	interface SomaAreaMensalProjecao {
		BigDecimal getTotalHectares();
		LocalDate getPrimeiraCompetencia();
		LocalDate getUltimaCompetencia();
		Long getMesesContidos();
	}

	/** Soma hectares para meses publicados integralmente contidos no intervalo. */
	@Query("""
			select
			  coalesce(sum(m.areaHectares), 0) as totalHectares,
			  min(m.competencia) as primeiraCompetencia,
			  max(m.competencia) as ultimaCompetencia,
			  count(m.id) as mesesContidos
			from AreaMensalQueimada m
			where m.tipoTerritorio = :tipoTerritorio
			  and m.territorioIbge = :territorioIbge
			  and m.competencia between :inicio and :fim
			""")
	SomaAreaMensalProjecao somarHectaresNaJanela(@Param("tipoTerritorio") TipoTerritorio tipoTerritorio,
			@Param("territorioIbge") String territorioIbge, @Param("inicio") LocalDate inicio,
			@Param("fim") LocalDate fim);
}
