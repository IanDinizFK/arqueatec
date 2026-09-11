package br.com.arqueatec.backend.service;
import br.com.arqueatec.backend.domain.contato.*; import java.util.List;
public record NovaSolicitacaoContato(String nome,String sobrenome,String localizacao,String email,String telefone,PerfilContato perfil,MotivoContato motivo,List<String> produtos,String mensagem,boolean consentimento,String versaoAviso,String website){ public NovaSolicitacaoContato{produtos=produtos==null?List.of():List.copyOf(produtos);} }
