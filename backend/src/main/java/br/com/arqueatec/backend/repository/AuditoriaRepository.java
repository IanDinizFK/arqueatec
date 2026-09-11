package br.com.arqueatec.backend.repository;

import br.com.arqueatec.backend.domain.auditoria.Auditoria;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.Instant;
import java.util.List;

/** Persistência dos metadados de auditoria. */
public interface AuditoriaRepository extends JpaRepository<Auditoria, Long> {
	List<Auditoria> findByRetencaoAteBeforeOrderByRetencaoAteAsc(Instant limite, Pageable pageable);
}
