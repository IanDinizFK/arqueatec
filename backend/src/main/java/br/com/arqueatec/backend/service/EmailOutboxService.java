package br.com.arqueatec.backend.service;

import br.com.arqueatec.backend.config.ContatoProperties;
import br.com.arqueatec.backend.domain.contato.*;
import br.com.arqueatec.backend.integration.mail.*;
import br.com.arqueatec.backend.observability.OperationalMetrics;
import br.com.arqueatec.backend.repository.EmailOutboxRepository;
import org.slf4j.*;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.*;

@Service
public class EmailOutboxService {
	private static final Logger log=LoggerFactory.getLogger(EmailOutboxService.class);
	private final EmailOutboxRepository repository; private final EmailGateway gateway; private final ContatoProperties properties; private final OperationalMetrics metrics; private final Clock clock;
	public EmailOutboxService(EmailOutboxRepository repository,EmailGateway gateway,ContatoProperties properties,OperationalMetrics metrics,Clock clock){this.repository=repository;this.gateway=gateway;this.properties=properties;this.metrics=metrics;this.clock=clock;}
	@Transactional
	public int processarLote(){var agora=clock.instant();var itens=repository.buscarDisponiveis(StatusEmail.PENDENTE,agora,PageRequest.of(0,properties.outboxBatchSize()));for(EmailOutbox outbox:itens)processar(outbox,agora);return itens.size();}
	private void processar(EmailOutbox outbox,Instant agora){outbox.bloquear(agora.plus(Duration.ofMinutes(2)));try{gateway.enviarNotificacao(outbox.getSolicitacao());outbox.sucesso(clock.instant());metrics.contactEmailSent();log.info("Notificação de contato enviada: outboxId={}",outbox.getId());}catch(MailDeliveryException exception){outbox.falha(clock.instant(),exception.getSafeCode());if(outbox.getStatus()==StatusEmail.FALHA)metrics.contactEmailFailed();else metrics.contactEmailRetry();log.warn("Falha na notificação de contato: outboxId={}, tentativa={}, codigo={}",outbox.getId(),outbox.getTentativas(),exception.getSafeCode());}}
}
