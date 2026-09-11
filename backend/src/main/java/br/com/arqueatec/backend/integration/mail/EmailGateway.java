package br.com.arqueatec.backend.integration.mail;

import br.com.arqueatec.backend.domain.contato.SolicitacaoContato;

public interface EmailGateway {
	void enviarNotificacao(SolicitacaoContato contato);
}
