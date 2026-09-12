package br.com.arqueatec.backend.repository.queimadas;

import br.com.arqueatec.backend.domain.queimadas.FocoQueimada;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Set;

/** Consultas idempotentes, retenção e recortes territoriais de focos de queimadas. */
public interface FocoQueimadaRepository extends JpaRepository<FocoQueimada, Long> {

	/** Verifica se uma chave de deduplicação já foi persistida. */
	boolean existsByChaveDeduplicacao(String chaveDeduplicacao);

	/** Identifica chaves já existentes a partir de um lote de candidatas para deduplicação. */
	@Query("select f.chaveDeduplicacao from FocoQueimada f where f.chaveDeduplicacao in :chaves")
	Set<String> buscarChavesExistentes(@Param("chaves") Collection<String> chaves);

	/** Contagem de focos associados a um lote de ingestão. */
	long countByLoteId(Long loteId);

	/** Contagem de focos no Brasil em uma janela temporal GMT. */
	long countByDeteccaoGmtBetween(Instant inicio, Instant fim);

	/** Contagem de focos em um estado por código IBGE na janela temporal. */
	long countByEstadoIbgeAndDeteccaoGmtBetween(String estadoIbge, Instant inicio, Instant fim);

	/** Contagem de focos em um município por código IBGE na janela temporal. */
	long countByMunicipioIbgeAndDeteccaoGmtBetween(String municipioIbge, Instant inicio, Instant fim);

	/** Exclui focos mais antigos que o limite de retenção preservando integridade referencial. */
	@Modifying
	@Query("delete from FocoQueimada f where f.deteccaoGmt < :limite")
	int excluirFocosAnterioresA(@Param("limite") Instant limite);

	/** Projeção tipada de ponto individual de foco para visualização cartográfica. */
	interface FocoPontoProjecao {
		Long getId();
		String getIdOrigem();
		BigDecimal getLatitude();
		BigDecimal getLongitude();
		Instant getDeteccaoGmt();
		String getSatelite();
		String getMunicipioIbge();
		String getEstadoIbge();
	}

	/** Projeção tipada de agrupamento geográfico em grade. */
	interface GradeFocoProjecao {
		BigDecimal getLatitude();
		BigDecimal getLongitude();
		Long getQuantidade();
	}

	/** Contagem exata de focos contidos em um recorte geográfico (bbox) e janela. */
	@Query("""
			select count(f) from FocoQueimada f
			where f.latitude between :latMin and :latMax
			  and f.longitude between :lonMin and :lonMax
			  and f.deteccaoGmt between :inicio and :fim
			  and (cast(:estadoIbge as string) is null or cast(:estadoIbge as string) = '' or f.estadoIbge = :estadoIbge)
			""")
	long contarFocosNoBbox(@Param("latMin") BigDecimal latMin, @Param("latMax") BigDecimal latMax,
			@Param("lonMin") BigDecimal lonMin, @Param("lonMax") BigDecimal lonMax,
			@Param("inicio") Instant inicio, @Param("fim") Instant fim,
			@Param("estadoIbge") String estadoIbge);

	/** Busca pontos de focos contidos em um recorte geográfico respeitando limites. */
	@Query("""
			select f.id as id, f.idOrigem as idOrigem, f.latitude as latitude,
			       f.longitude as longitude, f.deteccaoGmt as deteccaoGmt,
			       f.satelite as satelite, f.municipioIbge as municipioIbge,
			       f.estadoIbge as estadoIbge
			from FocoQueimada f
			where f.latitude between :latMin and :latMax
			  and f.longitude between :lonMin and :lonMax
			  and f.deteccaoGmt between :inicio and :fim
			  and (cast(:estadoIbge as string) is null or cast(:estadoIbge as string) = '' or f.estadoIbge = :estadoIbge)
			order by f.deteccaoGmt desc
			""")
	List<FocoPontoProjecao> buscarPontosNoBbox(@Param("latMin") BigDecimal latMin,
			@Param("latMax") BigDecimal latMax, @Param("lonMin") BigDecimal lonMin,
			@Param("lonMax") BigDecimal lonMax, @Param("inicio") Instant inicio,
			@Param("fim") Instant fim, @Param("estadoIbge") String estadoIbge, Pageable pageable);

	interface MunicipioNomeProjecao {
		String getId();
		String getNome();
	}

	@Query("""
			select distinct f.municipioIbge as id, f.municipio as nome
			from FocoQueimada f
			where f.municipioIbge in :ids
			""")
	List<MunicipioNomeProjecao> buscarNomesMunicipios(@Param("ids") java.util.Collection<String> ids);
}
