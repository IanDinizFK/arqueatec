package br.com.arqueatec.backend.domain.contato;
import jakarta.persistence.*; import java.time.Instant;
@Entity @Table(name="tb_consentimentos_contato") public class ConsentimentoContato {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) @Column(name="id_consentimento_contato") private Long id;
 @OneToOne(fetch=FetchType.LAZY,optional=false) @JoinColumn(name="fk_solicitacao_contato_id",nullable=false,unique=true) private SolicitacaoContato solicitacao;
 @Column(name="ds_versao_aviso",nullable=false,length=40) private String versaoAviso; @Column(name="tx_finalidade",nullable=false,columnDefinition="TEXT") private String finalidade;
 @Column(name="fl_aceito",nullable=false) private boolean aceito; @Column(name="dt_aceite",nullable=false) private Instant aceiteEm; @Column(name="dt_retencao_ate") private Instant retencaoAte; @Column(name="created_at",nullable=false) private Instant criadoEm;
 protected ConsentimentoContato(){} static ConsentimentoContato criar(SolicitacaoContato s,String v,String f,Instant a,Instant r){var x=new ConsentimentoContato();x.solicitacao=s;x.versaoAviso=v;x.finalidade=f;x.aceito=true;x.aceiteEm=a;x.retencaoAte=r;x.criadoEm=a;return x;}
 public String getVersaoAviso(){return versaoAviso;} public Instant getAceiteEm(){return aceiteEm;}
}
