package br.com.arqueatec.backend.service;

import br.com.arqueatec.backend.domain.auditoria.AcaoAuditoria;
import br.com.arqueatec.backend.domain.auditoria.ResultadoAuditoria;
import br.com.arqueatec.backend.domain.contato.*;
import br.com.arqueatec.backend.exception.*;
import br.com.arqueatec.backend.repository.EmailOutboxRepository;
import br.com.arqueatec.backend.repository.SolicitacaoContatoRepository;
import org.springframework.orm.ObjectOptimisticLockingFailureException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Service
public class AdminContatoService {
	private final SolicitacaoContatoRepository repository;
	private final EmailOutboxRepository outboxRepository;
	private final AuditoriaService auditoriaService;
	private final Clock clock;
	public AdminContatoService(SolicitacaoContatoRepository repository, EmailOutboxRepository outboxRepository,
			AuditoriaService auditoriaService, Clock clock) { this.repository=repository; this.outboxRepository=outboxRepository; this.auditoriaService=auditoriaService; this.clock=clock; }

	@Transactional(readOnly=true)
	public Page<SolicitacaoContato> listar(StatusAtendimento status, StatusEmail emailStatus, MotivoContato motivo, PerfilContato perfil, Instant inicio, Instant fim, Pageable pageable) {
		validarPeriodo(inicio,fim);
		Page<SolicitacaoContato> page = repository.buscarAdmin(status,emailStatus,motivo,perfil,inicio,fim,pageable);
		page.forEach(this::inicializarDetalhes);
		return page;
	}
	@Transactional(readOnly=true)
	public SolicitacaoContato buscar(UUID protocolo) { return repository.findWithDetailsByProtocolo(protocolo).orElseThrow(() -> new ResourceNotFoundException("contato", protocolo)); }
	@Transactional
	public SolicitacaoContato alterarStatus(UUID protocolo, StatusAtendimento status, long versao, Long autorId) {
		SolicitacaoContato contato=buscar(protocolo); if(contato.getVersao()!=versao) throw new ContatoVersionConflictException();
		contato.alterarStatus(status,autorId,clock.instant());
		try { repository.saveAndFlush(contato); } catch(ObjectOptimisticLockingFailureException exception) { throw new ContatoVersionConflictException(); }
		auditoriaService.registrar(autorId,"solicitacao_contato",contato.getId(),AcaoAuditoria.ALTERAR_STATUS,ResultadoAuditoria.SUCESSO,List.of("status_atendimento"));
		return contato;
	}
	@Transactional
	public void reprocessar(UUID protocolo, Long autorId) {
		EmailOutbox outbox=outboxRepository.findBySolicitacaoProtocolo(protocolo).orElseThrow(() -> new ResourceNotFoundException("contato",protocolo));
		try { outbox.reprocessar(clock.instant()); } catch(IllegalStateException exception) { throw new ContatoEmailStateException(); }
		auditoriaService.registrar(autorId,"solicitacao_contato",outbox.getSolicitacao().getId(),AcaoAuditoria.REPROCESSAR,ResultadoAuditoria.SUCESSO,List.of("status_email"));
	}
	private static void validarPeriodo(Instant inicio, Instant fim) { if(inicio!=null && fim!=null && inicio.isAfter(fim)) throw new ContatoRejeitadoException(); }
	private void inicializarDetalhes(SolicitacaoContato contato) { contato.getProdutos().size(); contato.getConsentimento().getVersaoAviso(); }
}
