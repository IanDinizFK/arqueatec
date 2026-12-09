package br.com.arqueatec.backend.service;

import br.com.arqueatec.backend.domain.auditoria.AcaoAuditoria;
import br.com.arqueatec.backend.domain.auditoria.ResultadoAuditoria;
import br.com.arqueatec.backend.domain.contato.MotivoContato;
import br.com.arqueatec.backend.domain.contato.PerfilContato;
import br.com.arqueatec.backend.domain.contato.SolicitacaoContato;
import br.com.arqueatec.backend.domain.contato.StatusAtendimento;
import br.com.arqueatec.backend.exception.ContatoRejeitadoException;
import br.com.arqueatec.backend.exception.ContatoVersionConflictException;
import br.com.arqueatec.backend.exception.ResourceNotFoundException;
import br.com.arqueatec.backend.repository.EmailOutboxRepository;
import br.com.arqueatec.backend.repository.SolicitacaoContatoRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.orm.ObjectOptimisticLockingFailureException;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

class AdminContatoServiceTest {
	private static final Instant AGORA = Instant.parse("2026-11-11T12:00:00Z");
	private static final Long AUTOR = 7L;

	private SolicitacaoContatoRepository repository;
	private AuditoriaService auditoriaService;
	private AdminContatoService service;
	private SolicitacaoContato contato;

	@BeforeEach
	void setUp() {
		repository = mock(SolicitacaoContatoRepository.class);
		auditoriaService = mock(AuditoriaService.class);
		service = new AdminContatoService(repository, mock(EmailOutboxRepository.class), auditoriaService,
				Clock.fixed(AGORA, ZoneOffset.UTC));
		contato = SolicitacaoContato.criar("a".repeat(64), "b".repeat(64), "Maria", "Silva", null, "m@x.com",
				"83999990000", PerfilContato.PRODUTOR, MotivoContato.COMPRA, "oi", List.of("Mel"), "v1", "atendimento",
				AGORA, AGORA.plusSeconds(3600), AGORA.plusSeconds(3600));
		when(repository.findWithDetailsByProtocolo(contato.getProtocolo())).thenReturn(Optional.of(contato));
	}

	@Test
	void deveConverterConflitoOtimistaDoFlushEm409SemAuditar() {
		when(repository.saveAndFlush(contato)).thenThrow(new ObjectOptimisticLockingFailureException(SolicitacaoContato.class, 1L));

		assertThatThrownBy(() -> service.alterarStatus(contato.getProtocolo(), StatusAtendimento.EM_ATENDIMENTO, 0L, AUTOR))
				.isInstanceOf(ContatoVersionConflictException.class)
				.hasFieldOrPropertyWithValue("code", "CONTACT_VERSION_CONFLICT");
		verifyNoInteractions(auditoriaService);
	}

	@Test
	void deveRejeitarVersaoDesatualizadaComConflito() {
		assertThatThrownBy(() -> service.alterarStatus(contato.getProtocolo(), StatusAtendimento.CONCLUIDA, 5L, AUTOR))
				.isInstanceOf(ContatoVersionConflictException.class);
		verify(repository, never()).saveAndFlush(any());
	}

	@Test
	void deveAlterarEstadoGravarEAuditar() {
		when(repository.saveAndFlush(contato)).thenReturn(contato);

		SolicitacaoContato resultado = service.alterarStatus(contato.getProtocolo(), StatusAtendimento.EM_ATENDIMENTO, 0L, AUTOR);

		assertThat(resultado.getStatusAtendimento()).isEqualTo(StatusAtendimento.EM_ATENDIMENTO);
		verify(auditoriaService).registrar(eq(AUTOR), eq("solicitacao_contato"), any(), eq(AcaoAuditoria.ALTERAR_STATUS),
				eq(ResultadoAuditoria.SUCESSO), eq(List.of("status_atendimento")));
	}

	@Test
	void deveInformarNaoEncontradoParaProtocoloInexistente() {
		UUID outro = UUID.randomUUID();
		when(repository.findWithDetailsByProtocolo(outro)).thenReturn(Optional.empty());
		assertThatThrownBy(() -> service.alterarStatus(outro, StatusAtendimento.CONCLUIDA, 0L, AUTOR))
				.isInstanceOf(ResourceNotFoundException.class);
	}

	@Test
	void deveRepassarFiltrosDeMotivoEPerfilAoRepositorio() {
		Pageable pagina = PageRequest.of(0, 20);
		Page<SolicitacaoContato> pageEsperada = new PageImpl<>(List.of(contato), pagina, 1);
		when(repository.buscarAdmin(null, null, MotivoContato.COMPRA, PerfilContato.PRODUTOR, null, null, pagina))
				.thenReturn(pageEsperada);

		Page<SolicitacaoContato> resultado = service.listar(null, null, MotivoContato.COMPRA, PerfilContato.PRODUTOR,
				null, null, pagina);

		assertThat(resultado.getContent()).containsExactly(contato);
	}

	@Test
	void deveRejeitarPeriodoComInicioPosteriorAoFim() {
		assertThatThrownBy(() -> service.listar(null, null, null, null, AGORA, AGORA.minusSeconds(1), PageRequest.of(0, 20)))
				.isInstanceOf(ContatoRejeitadoException.class);
		verify(repository, never()).buscarAdmin(any(), any(), any(), any(), any(), any(), any());
	}
}
