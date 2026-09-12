package br.com.arqueatec.backend.domain.contato;
import jakarta.persistence.*; import java.time.Instant;
@Entity @Table(name="tb_solicitacao_contato_produtos") public class ProdutoContato {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) @Column(name="id_solicitacao_contato_produto") private Long id;
 @ManyToOne(fetch=FetchType.LAZY,optional=false) @JoinColumn(name="fk_solicitacao_contato_id",nullable=false) private SolicitacaoContato solicitacao;
 @Column(name="ds_produto",nullable=false,length=100) private String produto; @Column(name="nu_ordem",nullable=false) private short ordem; @Column(name="created_at",nullable=false) private Instant criadoEm;
 protected ProdutoContato(){} static ProdutoContato criar(SolicitacaoContato s,String p,int o,Instant a){var x=new ProdutoContato();x.solicitacao=s;x.produto=p;x.ordem=(short)o;x.criadoEm=a;return x;}
 public String getProduto(){return produto;} public int getOrdem(){return ordem;}
}
