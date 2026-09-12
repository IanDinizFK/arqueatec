package br.com.arqueatec.backend.repository.queimadas;

import br.com.arqueatec.backend.domain.queimadas.RetratoQueimada;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

/** Consultas do retrato operacional e do último lote válido por fonte. */
public interface RetratoQueimadaRepository extends JpaRepository<RetratoQueimada, Long> {

	/** Localiza o retrato associado a uma fonte pelo ID da fonte. */
	Optional<RetratoQueimada> findByFonteId(Long fonteId);

	/** Localiza o retrato associado a uma fonte pelo código. */
	@Query("select r from RetratoQueimada r where r.fonte.codigo = :codigoFonte")
	Optional<RetratoQueimada> findByFonteCodigo(@Param("codigoFonte") String codigoFonte);

	/** Carrega o retrato carregando a fonte e o último lote válido atomicamente. */
	@EntityGraph(attributePaths = {"fonte", "loteValido"})
	@Query("select r from RetratoQueimada r where r.fonte.codigo = :codigoFonte")
	Optional<RetratoQueimada> buscarPorFonteCodigoComLote(@Param("codigoFonte") String codigoFonte);
}
