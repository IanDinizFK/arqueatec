package br.com.arqueatec.backend.integration.mail;

import br.com.arqueatec.backend.service.EmailOutboxService;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component public class EmailOutboxJob { private final EmailOutboxService service; public EmailOutboxJob(EmailOutboxService service){this.service=service;} @Scheduled(cron="${arqueatec.contact.outbox-cron}") public void executar(){service.processarLote();} }
