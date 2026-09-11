package br.com.arqueatec.backend.repository;
import br.com.arqueatec.backend.domain.contato.*; import org.springframework.data.domain.Pageable; import org.springframework.data.jpa.repository.*; import org.springframework.data.repository.query.Param; import jakarta.persistence.LockModeType; import java.time.Instant; import java.util.*;
public interface EmailOutboxRepository extends JpaRepository<EmailOutbox,Long>{
 @Lock(LockModeType.PESSIMISTIC_WRITE) @EntityGraph(attributePaths={"solicitacao","solicitacao.produtos"})
 @Query("select o from EmailOutbox o where o.status=:status and o.proximaTentativa<=:agora and (o.bloqueadoAte is null or o.bloqueadoAte<=:agora) order by o.id")
 List<EmailOutbox> buscarDisponiveis(@Param("status") StatusEmail status,@Param("agora") Instant agora,Pageable pageable);
 Optional<EmailOutbox> findBySolicitacaoProtocolo(UUID protocolo);
}
