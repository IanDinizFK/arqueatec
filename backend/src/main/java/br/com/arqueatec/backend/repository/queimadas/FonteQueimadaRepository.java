package br.com.arqueatec.backend.repository.queimadas;

import br.com.arqueatec.backend.domain.queimadas.FonteQueimada;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

/** Consultas de metadados das fontes públicas oficiais de queimadas. */
public interface FonteQueimadaRepository extends JpaRepository<FonteQueimada, Long> {

	/** Localiza fonte pelo código técnico único (ex.: INPE, MAPBIOMAS). */
	Optional<FonteQueimada> findByCodigo(String codigo);

	/** Localiza fonte ativa pelo código técnico. */
	Optional<FonteQueimada> findByCodigoAndAtivaTrue(String codigo);

	/** Verifica existência de fonte com o código especificado. */
	boolean existsByCodigo(String codigo);

	/** Lista todas as fontes ativas ordenadas pelo nome. */
	List<FonteQueimada> findByAtivaTrueOrderByNomeAsc();
}
