package br.com.arqueatec.backend.domain.contato;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.*;

@Entity @Table(name="tb_solicitacoes_contato")
public class SolicitacaoContato {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) @Column(name="id_solicitacao_contato") private Long id;
 @Column(name="ek_protocolo",nullable=false,unique=true,updatable=false) private UUID protocolo;
 @org.hibernate.annotations.JdbcTypeCode(java.sql.Types.CHAR) @Column(name="ek_idempotencia_hash",nullable=false,unique=true,length=64) private String idempotenciaHash;
 @org.hibernate.annotations.JdbcTypeCode(java.sql.Types.CHAR) @Column(name="ek_payload_hash",nullable=false,length=64) private String payloadHash;
 @Column(name="ds_nome",length=100) private String nome;
 @Column(name="ds_sobrenome",length=100) private String sobrenome;
 @Column(name="ds_localizacao",length=150) private String localizacao;
 @Column(name="ds_email",length=254) private String email;
 @Column(name="ds_telefone",length=30) private String telefone;
 @Enumerated(EnumType.STRING) @Column(name="ds_perfil",nullable=false,length=50) private PerfilContato perfil;
 @Enumerated(EnumType.STRING) @Column(name="ds_motivo",nullable=false,length=50) private MotivoContato motivo;
 @Column(name="tx_mensagem",length=4000) private String mensagem;
 @Enumerated(EnumType.STRING) @Column(name="ds_status_atendimento",nullable=false,length=30) private StatusAtendimento statusAtendimento;
 @Enumerated(EnumType.STRING) @Column(name="ds_status_email",nullable=false,length=20) private StatusEmail statusEmail;
 @Column(name="dt_retencao_ate",nullable=false) private Instant retencaoAte;
 @Column(name="dt_anonimizado") private Instant anonimizadoEm;
 @Version @Column(name="nu_versao",nullable=false) private Long versao;
 @Column(name="created_at",nullable=false,updatable=false) private Instant criadoEm;
 @Column(name="updated_at",nullable=false) private Instant atualizadoEm;
 @Column(name="updated_by") private Long atualizadoPor;
 @Column(name="deleted_at") private Instant excluidoEm;
 @Column(name="deleted_by") private Long excluidoPor;
 @org.hibernate.annotations.BatchSize(size=500) @OneToMany(mappedBy="solicitacao",cascade=CascadeType.ALL,orphanRemoval=true) @OrderBy("ordem asc") private List<ProdutoContato> produtos=new ArrayList<>();
 @OneToOne(mappedBy="solicitacao",cascade=CascadeType.ALL,orphanRemoval=true,fetch=FetchType.LAZY) private ConsentimentoContato consentimento;
 @OneToOne(mappedBy="solicitacao",cascade=CascadeType.ALL,orphanRemoval=true,fetch=FetchType.LAZY) private EmailOutbox outbox;
 protected SolicitacaoContato() {}
 public static SolicitacaoContato criar(String idem,String payload,String nome,String sobrenome,String localizacao,String email,String telefone,PerfilContato perfil,MotivoContato motivo,String mensagem,List<String> produtos,String versaoAviso,String finalidade,Instant agora,Instant retencaoAte,Instant retencaoConsentimento){
  var s=new SolicitacaoContato(); s.protocolo=UUID.randomUUID(); s.idempotenciaHash=Objects.requireNonNull(idem); s.payloadHash=Objects.requireNonNull(payload);
  s.nome=obrigatorio(nome); s.sobrenome=obrigatorio(sobrenome); s.localizacao=opcional(localizacao); s.email=obrigatorio(email).toLowerCase(Locale.ROOT); s.telefone=obrigatorio(telefone);
  s.perfil=Objects.requireNonNull(perfil); s.motivo=Objects.requireNonNull(motivo); s.mensagem=opcional(mensagem); s.statusAtendimento=StatusAtendimento.RECEBIDA; s.statusEmail=StatusEmail.PENDENTE;
  s.criadoEm=agora; s.atualizadoEm=agora; s.retencaoAte=retencaoAte; s.versao=0L;
  for(int i=0;i<produtos.size();i++) s.produtos.add(ProdutoContato.criar(s,produtos.get(i),i,agora));
  s.consentimento=ConsentimentoContato.criar(s,versaoAviso,finalidade,agora,retencaoConsentimento);
  s.outbox=EmailOutbox.criar(s,agora); return s;
 }
 public void alterarStatus(StatusAtendimento status,Long autor,Instant agora){statusAtendimento=Objects.requireNonNull(status); atualizadoPor=Objects.requireNonNull(autor); atualizadoEm=agora;}
 public void marcarEmail(StatusEmail status,Instant agora){statusEmail=status; atualizadoEm=agora;}
 public void anonimizar(Instant agora){nome=null;sobrenome=null;localizacao=null;email=null;telefone=null;mensagem=null;produtos.clear();anonimizadoEm=agora;excluidoEm=agora;atualizadoEm=agora;}
 @PreUpdate void atualizarTempo(){atualizadoEm=Instant.now();}
 private static String obrigatorio(String v){v=Objects.requireNonNull(v).trim();if(v.isEmpty())throw new IllegalArgumentException("Campo obrigatório");return v;}
 private static String opcional(String v){return v==null||v.isBlank()?null:v.trim();}
 public Long getId(){return id;} public UUID getProtocolo(){return protocolo;} public String getPayloadHash(){return payloadHash;} public String getNome(){return nome;} public String getSobrenome(){return sobrenome;} public String getLocalizacao(){return localizacao;} public String getEmail(){return email;} public String getTelefone(){return telefone;} public PerfilContato getPerfil(){return perfil;} public MotivoContato getMotivo(){return motivo;} public String getMensagem(){return mensagem;} public StatusAtendimento getStatusAtendimento(){return statusAtendimento;} public StatusEmail getStatusEmail(){return statusEmail;} public Instant getCriadoEm(){return criadoEm;} public Instant getRetencaoAte(){return retencaoAte;} public Instant getAnonimizadoEm(){return anonimizadoEm;} public Long getVersao(){return versao;} public List<ProdutoContato> getProdutos(){return List.copyOf(produtos);} public ConsentimentoContato getConsentimento(){return consentimento;} public EmailOutbox getOutbox(){return outbox;}
}
