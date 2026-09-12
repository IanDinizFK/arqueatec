package br.com.arqueatec.backend.domain.contato;
import jakarta.persistence.*; import java.time.*;
@Entity @Table(name="tb_email_outbox") public class EmailOutbox {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) @Column(name="id_email_outbox") private Long id;
 @OneToOne(fetch=FetchType.LAZY,optional=false) @JoinColumn(name="fk_solicitacao_contato_id",nullable=false,unique=true) private SolicitacaoContato solicitacao;
 @Enumerated(EnumType.STRING) @Column(name="ds_status",nullable=false,length=20) private StatusEmail status; @Column(name="nu_tentativas",nullable=false) private short tentativas;
 @Column(name="dt_proxima_tentativa",nullable=false) private Instant proximaTentativa; @Column(name="dt_bloqueado_ate") private Instant bloqueadoAte; @Column(name="dt_enviado") private Instant enviadoEm;
 @Column(name="ds_ultimo_erro_codigo",length=80) private String ultimoErroCodigo; @Version @Column(name="nu_versao",nullable=false) private Long versao;
 @Column(name="created_at",nullable=false) private Instant criadoEm; @Column(name="updated_at",nullable=false) private Instant atualizadoEm;
 protected EmailOutbox(){} static EmailOutbox criar(SolicitacaoContato s,Instant a){var x=new EmailOutbox();x.solicitacao=s;x.status=StatusEmail.PENDENTE;x.proximaTentativa=a;x.criadoEm=a;x.atualizadoEm=a;x.versao=0L;return x;}
 public void bloquear(Instant ate){bloqueadoAte=ate;}
 public void sucesso(Instant agora){status=StatusEmail.ENVIADO;enviadoEm=agora;bloqueadoAte=null;ultimoErroCodigo=null;atualizadoEm=agora;solicitacao.marcarEmail(status,agora);}
 public void falha(Instant agora,String codigo){tentativas++;ultimoErroCodigo=codigo;bloqueadoAte=null;status=tentativas>=3?StatusEmail.FALHA:StatusEmail.PENDENTE;proximaTentativa=agora.plus(tentativas==1?Duration.ofMinutes(5):Duration.ofMinutes(30));atualizadoEm=agora;solicitacao.marcarEmail(status,agora);}
 public void reprocessar(Instant agora){if(status!=StatusEmail.FALHA)throw new IllegalStateException("Outbox não falhou");status=StatusEmail.PENDENTE;tentativas=0;proximaTentativa=agora;ultimoErroCodigo=null;atualizadoEm=agora;solicitacao.marcarEmail(status,agora);}
 public Long getId(){return id;} public SolicitacaoContato getSolicitacao(){return solicitacao;} public StatusEmail getStatus(){return status;} public int getTentativas(){return tentativas;} public Instant getProximaTentativa(){return proximaTentativa;}
}
