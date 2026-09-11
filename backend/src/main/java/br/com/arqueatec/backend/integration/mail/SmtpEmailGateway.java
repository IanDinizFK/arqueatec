package br.com.arqueatec.backend.integration.mail;

import br.com.arqueatec.backend.config.ContatoProperties;
import br.com.arqueatec.backend.domain.contato.SolicitacaoContato;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Component;

@Component
public class SmtpEmailGateway implements EmailGateway {
	private final JavaMailSender sender; private final ContatoProperties properties;
	public SmtpEmailGateway(JavaMailSender sender,ContatoProperties properties){this.sender=sender;this.properties=properties;}
	@Override public void enviarNotificacao(SolicitacaoContato contato){
		if(!properties.mailEnabled())throw new MailDeliveryException("MAIL_DISABLED");
		SimpleMailMessage message=new SimpleMailMessage(); message.setFrom(properties.mailFrom()); message.setTo(properties.mailTo());
		message.setReplyTo(contato.getEmail()); message.setSubject("Novo contato Arqueatec — protocolo "+contato.getProtocolo());
		message.setText(corpo(contato)); try{sender.send(message);}catch(MailException exception){throw new MailDeliveryException("SMTP_FAILURE",exception);}
	}
	private static String corpo(SolicitacaoContato c){return "Protocolo: "+c.getProtocolo()+"\nNome: "+c.getNome()+" "+c.getSobrenome()+"\nE-mail: "+c.getEmail()+"\nTelefone: "+c.getTelefone()+"\nPerfil: "+c.getPerfil()+"\nMotivo: "+c.getMotivo()+"\nProdutos: "+c.getProdutos().stream().map(p->p.getProduto()).toList()+"\nMensagem: "+(c.getMensagem()==null?"":c.getMensagem());}
}
