package br.com.arqueatec.backend.repository.queimadas;

import br.com.arqueatec.backend.domain.queimadas.AgregadoDiarioQueimada;
import br.com.arqueatec.backend.domain.queimadas.TipoTerritorio;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

/** Consultas analíticas e séries históricas de agregados diários por território. */
public interface AgregadoDiarioQueimadaRepository extends JpaRepository<AgregadoDiarioQueimada, Long> {

	/** Busca agregado diário específico por chave natural única. */
	Optional<AgregadoDiarioQueimada> findByTipoTerritorioAndTerritorioIbgeAndDataReferencia(
			TipoTerritorio tipoTerritorio, String territorioIbge, LocalDate dataReferencia);

	/** Lista série diária de agregados em uma janela territorial ordenada por data decrescente. */
	List<AgregadoDiarioQueimada> findByTipoTerritorioAndTerritorioIbgeAndDataReferenciaBetweenOrderByDataReferenciaDesc(
			TipoTerritorio tipoTerritorio, String territorioIbge, LocalDate inicio, LocalDate fim);

	/** Projeção consolidada de métricas ponderadas para o painel analítico. */
	interface ResumoAgregadoProjecao {
		Long getTotalFocos();
		BigDecimal getSomaRisco();
		Long getAmostrasRisco();
		BigDecimal getSomaFrp();
		Long getAmostrasFrp();
		BigDecimal getSomaPrecipitacao();
		Long getAmostrasPrecipitacao();
		Long getSomaDiasSemChuva();
		Long getAmostrasDiasSemChuva();
	}

	/** Projeção de contagem de focos agrupada por território. */
	interface RankingTerritorioProjecao {
		String getTerritorioIbge();
		Long getTotalFocos();
	}

	/** Calcula a consolidação analítica de uma janela sem realizar média de médias. */
	@Query("""
			select
			  coalesce(sum(a.focos), 0) as totalFocos,
			  coalesce(sum(a.somaRisco), 0) as somaRisco,
			  coalesce(sum(a.amostrasRisco), 0) as amostrasRisco,
			  coalesce(sum(a.somaFrp), 0) as somaFrp,
			  coalesce(sum(a.amostrasFrp), 0) as amostrasFrp,
			  coalesce(sum(a.somaPrecipitacao), 0) as somaPrecipitacao,
			  coalesce(sum(a.amostrasPrecipitacao), 0) as amostrasPrecipitacao,
			  coalesce(sum(a.somaDiasSemChuva), 0) as somaDiasSemChuva,
			  coalesce(sum(a.amostrasDiasSemChuva), 0) as amostrasDiasSemChuva
			from AgregadoDiarioQueimada a
			where a.tipoTerritorio = :tipoTerritorio
			  and a.territorioIbge = :territorioIbge
			  and a.dataReferencia between :inicio and :fim
			""")
	ResumoAgregadoProjecao calcularResumoJanela(@Param("tipoTerritorio") TipoTerritorio tipoTerritorio,
			@Param("territorioIbge") String territorioIbge, @Param("inicio") LocalDate inicio,
			@Param("fim") LocalDate fim);

	/** Ranking de municípios mais afetados na janela, opcionalmente filtrado por estado. */
	@Query("""
			select a.territorioIbge as territorioIbge, coalesce(sum(a.focos), 0) as totalFocos
			from AgregadoDiarioQueimada a
			where a.tipoTerritorio = br.com.arqueatec.backend.domain.queimadas.TipoTerritorio.MUNICIPIO
			  and (:estadoIbge is null or :estadoIbge = '' or a.territorioIbge like concat(:estadoIbge, '%'))
			  and a.dataReferencia between :inicio and :fim
			group by a.territorioIbge
			order by coalesce(sum(a.focos), 0) desc
			""")
	List<RankingTerritorioProjecao> buscarRankingMunicipios(@Param("estadoIbge") String estadoIbge,
			@Param("inicio") LocalDate inicio, @Param("fim") LocalDate fim, Pageable pageable);

	/** Consolidação de focos de todos os estados na janela para exibição cartográfica. */
	@Query("""
			select a.territorioIbge as territorioIbge, coalesce(sum(a.focos), 0) as totalFocos
			from AgregadoDiarioQueimada a
			where a.tipoTerritorio = br.com.arqueatec.backend.domain.queimadas.TipoTerritorio.ESTADO
			  and a.dataReferencia between :inicio and :fim
			group by a.territorioIbge
			order by coalesce(sum(a.focos), 0) desc
			""")
	List<RankingTerritorioProjecao> consolidarEstadosNaJanela(@Param("inicio") LocalDate inicio,
			@Param("fim") LocalDate fim);
}
