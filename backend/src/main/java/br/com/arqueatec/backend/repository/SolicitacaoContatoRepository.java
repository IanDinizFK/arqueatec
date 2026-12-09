package br.com.arqueatec.backend.repository;
import br.com.arqueatec.backend.domain.contato.*; import jakarta.persistence.QueryHint; import org.hibernate.jpa.HibernateHints; import org.springframework.data.domain.*; import org.springframework.data.jpa.repository.*; import org.springframework.data.repository.query.Param; import java.time.Instant; import java.util.*; import java.util.stream.Stream;
public interface SolicitacaoContatoRepository extends JpaRepository<SolicitacaoContato,Long>{
 /** Filtro administrativo comum à listagem, à contagem e à exportação; registros anonimizados/excluídos nunca entram. */
 String FILTRO_ADMIN="from SolicitacaoContato s where s.excluidoEm is null and (:status is null or s.statusAtendimento=:status) and (:emailStatus is null or s.statusEmail=:emailStatus) and (:motivo is null or s.motivo=:motivo) and (:perfil is null or s.perfil=:perfil) and (cast(:inicio as timestamp) is null or s.criadoEm>=:inicio) and (cast(:fim as timestamp) is null or s.criadoEm<:fim)";
 Optional<SolicitacaoContato> findByProtocolo(UUID protocolo);
 Optional<SolicitacaoContato> findByIdempotenciaHash(String hash);
 @EntityGraph(attributePaths={"produtos","consentimento","outbox"})
 @Query("select s from SolicitacaoContato s where s.protocolo=:protocolo and s.excluidoEm is null")
 Optional<SolicitacaoContato> findWithDetailsByProtocolo(@Param("protocolo") UUID protocolo);
 /** Os one-to-one inversos entram por join; os produtos são carregados em lote (@BatchSize), evitando N+1 e paginação em memória. */
 @EntityGraph(attributePaths={"consentimento","outbox"})
 @Query(value="select s "+FILTRO_ADMIN,countQuery="select count(s) "+FILTRO_ADMIN)
 Page<SolicitacaoContato> buscarAdmin(@Param("status") StatusAtendimento status,@Param("emailStatus") StatusEmail emailStatus,@Param("motivo") MotivoContato motivo,@Param("perfil") PerfilContato perfil,@Param("inicio") Instant inicio,@Param("fim") Instant fim,Pageable pageable);
 @Query("select count(s) "+FILTRO_ADMIN)
 long contarAdmin(@Param("status") StatusAtendimento status,@Param("emailStatus") StatusEmail emailStatus,@Param("motivo") MotivoContato motivo,@Param("perfil") PerfilContato perfil,@Param("inicio") Instant inicio,@Param("fim") Instant fim);
 /** Cursor para exportação; exige transação aberta e deve ser fechado pelo chamador. */
 @EntityGraph(attributePaths={"consentimento","outbox"})
 @QueryHints({@QueryHint(name=HibernateHints.HINT_FETCH_SIZE,value="500"),@QueryHint(name=HibernateHints.HINT_READ_ONLY,value="true")})
 @Query("select s "+FILTRO_ADMIN+" order by s.criadoEm desc, s.id desc")
 Stream<SolicitacaoContato> streamAdmin(@Param("status") StatusAtendimento status,@Param("emailStatus") StatusEmail emailStatus,@Param("motivo") MotivoContato motivo,@Param("perfil") PerfilContato perfil,@Param("inicio") Instant inicio,@Param("fim") Instant fim);
 @Query("select s from SolicitacaoContato s where s.anonimizadoEm is null and s.retencaoAte<=:agora order by s.id")
 List<SolicitacaoContato> buscarParaAnonimizar(@Param("agora") Instant agora,Pageable pageable);
}
