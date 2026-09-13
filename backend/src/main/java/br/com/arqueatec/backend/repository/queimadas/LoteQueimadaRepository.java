package br.com.arqueatec.backend.repository.queimadas;

import br.com.arqueatec.backend.domain.queimadas.LoteQueimada;
import br.com.arqueatec.backend.domain.queimadas.StatusLoteQueimada;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

/** Consultas de lotes rastreáveis de coleta e publicação de queimadas. */
public interface LoteQueimadaRepository extends JpaRepository<LoteQueimada, Long> {

	/** Busca lote por ID da fonte e hash SHA-256 para garantia de idempotência. */
	Optional<LoteQueimada> findByFonteIdAndHashConteudo(Long fonteId, String hashConteudo);

	/** Busca lote por código da fonte e hash SHA-256. */
	@Query("""
			select lote from LoteQueimada lote
			where lote.fonte.codigo = :codigoFonte and lote.hashConteudo = :hashConteudo
			""")
	Optional<LoteQueimada> buscarPorFonteCodigoEHash(@Param("codigoFonte") String codigoFonte,
			@Param("hashConteudo") String hashConteudo);

	/** Localiza o último lote publicado de uma fonte por competência. */
	Optional<LoteQueimada> findFirstByFonteIdAndStatusOrderByCompetenciaFimDesc(Long fonteId,
			StatusLoteQueimada status);

	/** Localiza o último lote publicado de uma fonte por código. */
	@Query("""
			select lote from LoteQueimada lote
			where lote.fonte.codigo = :codigoFonte and lote.status = :status
			order by lote.competenciaFim desc
			limit 1
			""")
	Optional<LoteQueimada> buscarUltimoPorFonteCodigoEStatus(@Param("codigoFonte") String codigoFonte,
			@Param("status") StatusLoteQueimada status);

	/** Lista lotes concluídos em uma faixa de competência. */
	List<LoteQueimada> findByFonteIdAndCompetenciaFimBetweenOrderByCompetenciaFimDesc(Long fonteId,
			LocalDate inicio, LocalDate fim);

	/** Lista competências já publicadas para evitar downloads históricos repetidos. */
	@Query("""
			select distinct lote.competenciaFim from LoteQueimada lote
			where lote.fonte.codigo = :codigoFonte
			  and lote.status = :status
			  and lote.competenciaFim between :inicio and :fim
			""")
	List<LocalDate> buscarCompetenciasPublicadas(@Param("codigoFonte") String codigoFonte,
			@Param("status") StatusLoteQueimada status, @Param("inicio") LocalDate inicio,
			@Param("fim") LocalDate fim);

	/** Lista lotes publicados que interceptam o intervalo de competência informado. */
	@Query("""
			select lote from LoteQueimada lote
			where lote.fonte.codigo = :codigoFonte
			  and lote.status = :status
			  and lote.competenciaInicio <= :fim
			  and lote.competenciaFim >= :inicio
			""")
	List<LoteQueimada> buscarLotesPublicadosNoIntervalo(@Param("codigoFonte") String codigoFonte,
			@Param("status") StatusLoteQueimada status, @Param("inicio") LocalDate inicio,
			@Param("fim") LocalDate fim);
}
