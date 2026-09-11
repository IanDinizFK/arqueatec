package br.com.arqueatec.backend.service;

import br.com.arqueatec.backend.config.ContatoProperties;
import br.com.arqueatec.backend.observability.OperationalMetrics;
import br.com.arqueatec.backend.repository.SolicitacaoContatoRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.Clock;

@Service public class RetencaoContatoService { private final SolicitacaoContatoRepository repository; private final ContatoProperties properties; private final OperationalMetrics metrics; private final Clock clock; public RetencaoContatoService(SolicitacaoContatoRepository repository,ContatoProperties properties,OperationalMetrics metrics,Clock clock){this.repository=repository;this.properties=properties;this.metrics=metrics;this.clock=clock;} @Transactional public int anonimizarVencidos(){var agora=clock.instant();var contatos=repository.buscarParaAnonimizar(agora,PageRequest.of(0,properties.retentionBatchSize()));contatos.forEach(c->{c.anonimizar(agora);metrics.contactAnonymized();});return contatos.size();} }
