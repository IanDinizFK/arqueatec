package br.com.arqueatec.backend.repository;
import br.com.arqueatec.backend.domain.contato.*; import org.springframework.data.domain.*; import org.springframework.data.jpa.repository.*; import org.springframework.data.repository.query.Param; import java.time.Instant; import java.util.*;
public interface SolicitacaoContatoRepository extends JpaRepository<SolicitacaoContato,Long>{
 Optional<SolicitacaoContato> findByProtocolo(UUID protocolo);
 Optional<SolicitacaoContato> findByIdempotenciaHash(String hash);
 @EntityGraph(attributePaths={"produtos","consentimento","outbox"})
 @Query("select s from SolicitacaoContato s where s.protocolo=:protocolo and s.excluidoEm is null")
 Optional<SolicitacaoContato> findWithDetailsByProtocolo(@Param("protocolo") UUID protocolo);
 @Query("select s from SolicitacaoContato s where s.excluidoEm is null and (:status is null or s.statusAtendimento=:status) and (:emailStatus is null or s.statusEmail=:emailStatus) and (:inicio is null or s.criadoEm>=:inicio) and (:fim is null or s.criadoEm<:fim)")
 Page<SolicitacaoContato> buscarAdmin(@Param("status") StatusAtendimento status,@Param("emailStatus") StatusEmail emailStatus,@Param("inicio") Instant inicio,@Param("fim") Instant fim,Pageable pageable);
 @Query("select s from SolicitacaoContato s where s.anonimizadoEm is null and s.retencaoAte<=:agora order by s.id")
 List<SolicitacaoContato> buscarParaAnonimizar(@Param("agora") Instant agora,Pageable pageable);
}
