package br.com.arqueatec.backend.repository;

import br.com.arqueatec.backend.domain.contato.ContatoExportacao;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;

/** Persistência do registro de exportações de contatos. */
public interface ContatoExportacaoRepository extends JpaRepository<ContatoExportacao, Long> {
	@Modifying
	@Query("delete from ContatoExportacao e where e.exportadoEm < :limite")
	int excluirAnterioresA(@Param("limite") Instant limite);
}
