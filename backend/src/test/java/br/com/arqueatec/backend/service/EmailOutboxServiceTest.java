package br.com.arqueatec.backend.service;

import br.com.arqueatec.backend.config.ContatoProperties;
import br.com.arqueatec.backend.domain.contato.*;
import br.com.arqueatec.backend.integration.mail.EmailGateway;
import br.com.arqueatec.backend.integration.mail.MailDeliveryException;
import br.com.arqueatec.backend.observability.OperationalMetrics;
import br.com.arqueatec.backend.repository.EmailOutboxRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Pageable;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class EmailOutboxServiceTest {

	@Mock
	private EmailOutboxRepository repository;

	@Mock
	private EmailGateway gateway;

	@Mock
	private OperationalMetrics metrics;

	private final Instant agora = Instant.parse("2026-09-10T12:00:00Z");
	private final Clock clock = Clock.fixed(agora, ZoneOffset.UTC);

	private EmailOutboxService service;

	@BeforeEach
	void setUp() {
		ContatoProperties properties = new ContatoProperties(
				180, 180, 5, Duration.ofMinutes(1), 20, 100,
				"0 * * * * *", "0 0 2 * * *", false,
				"noreply@arqueatec.com.br", "dest@arqueatec.com.br", "dpo@arqueatec.com.br");

		service = new EmailOutboxService(repository, gateway, properties, metrics, clock);
	}

	@Test
	void deveRetornarZeroQuandoNaoHouverItensPendentes() {
		when(repository.buscarDisponiveis(eq(StatusEmail.PENDENTE), eq(agora), any(Pageable.class)))
				.thenReturn(List.of());

		int processados = service.processarLote();

		assertThat(processados).isZero();
		verify(gateway, never()).enviarNotificacao(any());
	}

	@Test
	void deveProcessarEEnviarComSucesso() {
		SolicitacaoContato contato = criarContato();
		EmailOutbox outbox = contato.getOutbox();

		when(repository.buscarDisponiveis(eq(StatusEmail.PENDENTE), eq(agora), any(Pageable.class)))
				.thenReturn(List.of(outbox));

		int processados = service.processarLote();

		assertThat(processados).isEqualTo(1);
		assertThat(outbox.getStatus()).isEqualTo(StatusEmail.ENVIADO);
		verify(gateway).enviarNotificacao(contato);
		verify(metrics).contactEmailSent();
	}

	@Test
	void deveTratarFalhaDeEnvioEIncrementarTentativas() {
		SolicitacaoContato contato = criarContato();
		EmailOutbox outbox = contato.getOutbox();

		when(repository.buscarDisponiveis(eq(StatusEmail.PENDENTE), eq(agora), any(Pageable.class)))
				.thenReturn(List.of(outbox));
		doThrow(new MailDeliveryException("SMTP_UNAVAILABLE")).when(gateway).enviarNotificacao(contato);

		int processados = service.processarLote();

		assertThat(processados).isEqualTo(1);
		assertThat(outbox.getStatus()).isEqualTo(StatusEmail.PENDENTE);
		assertThat(outbox.getTentativas()).isEqualTo(1);
		verify(metrics).contactEmailRetry();
	}

	private static SolicitacaoContato criarContato() {
		Instant agora = Instant.parse("2026-09-10T12:00:00Z");
		return SolicitacaoContato.criar(
				"a".repeat(64), "b".repeat(64), "Carlos", "Silva", null,
				"carlos@example.com", "83999999999", PerfilContato.PRODUTOR,
				MotivoContato.COMPRA, "Mensagem de teste", List.of("NoFire"),
				"v1", "Contato", agora, agora.plusSeconds(86400), null);
	}
}
