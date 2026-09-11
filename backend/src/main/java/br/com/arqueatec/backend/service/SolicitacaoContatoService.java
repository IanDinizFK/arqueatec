package br.com.arqueatec.backend.service;

import br.com.arqueatec.backend.config.ContatoProperties;
import br.com.arqueatec.backend.domain.auditoria.AcaoAuditoria;
import br.com.arqueatec.backend.domain.auditoria.ResultadoAuditoria;
import br.com.arqueatec.backend.domain.contato.SolicitacaoContato;
import br.com.arqueatec.backend.exception.ContatoIdempotenciaConflictException;
import br.com.arqueatec.backend.exception.ContatoRejeitadoException;
import br.com.arqueatec.backend.observability.OperationalMetrics;
import br.com.arqueatec.backend.repository.SolicitacaoContatoRepository;
import br.com.arqueatec.backend.security.ContactRateLimiter;
import br.com.arqueatec.backend.security.HoneypotValidator;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Clock;
import java.time.ZoneOffset;
import java.util.Comparator;
import java.util.HexFormat;
import java.util.Locale;
import java.util.Objects;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class SolicitacaoContatoService {
	private static final String FINALIDADE = "Responder à solicitação enviada pelo formulário de contato.";
	private final SolicitacaoContatoRepository repository;
	private final ContactRateLimiter rateLimiter;
	private final HoneypotValidator honeypotValidator;
	private final ContatoProperties properties;
	private final AuditoriaService auditoriaService;
	private final OperationalMetrics metrics;
	private final Clock clock;
	private final ConcurrentHashMap<String, Object> idempotencyLocks = new ConcurrentHashMap<>();

	public SolicitacaoContatoService(SolicitacaoContatoRepository repository, ContactRateLimiter rateLimiter,
			HoneypotValidator honeypotValidator, ContatoProperties properties, AuditoriaService auditoriaService,
			OperationalMetrics metrics, Clock clock) {
		this.repository = repository;
		this.rateLimiter = rateLimiter;
		this.honeypotValidator = honeypotValidator;
		this.properties = properties;
		this.auditoriaService = auditoriaService;
		this.metrics = metrics;
		this.clock = clock;
	}

	@Transactional
	public ResultadoRecebimento receber(UUID idempotencyKey, NovaSolicitacaoContato command, String origem) {
		Objects.requireNonNull(idempotencyKey, "idempotencyKey");
		Objects.requireNonNull(command, "command");
		if (!command.consentimento()) throw new ContatoRejeitadoException();
		honeypotValidator.validar(command.website());
		String keyHash = sha256(idempotencyKey.toString());
		String payloadHash = sha256(canonicalizar(command));
		Object lock = idempotencyLocks.computeIfAbsent(keyHash, ignored -> new Object());
		try {
			synchronized (lock) {
				var existente = repository.findByIdempotenciaHash(keyHash);
				if (existente.isPresent()) {
					if (!MessageDigest.isEqual(payloadHash.getBytes(StandardCharsets.US_ASCII),
							existente.get().getPayloadHash().getBytes(StandardCharsets.US_ASCII))) {
						throw new ContatoIdempotenciaConflictException();
					}
					metrics.contactReplay();
					return new ResultadoRecebimento(existente.get(), true);
				}
				rateLimiter.consumir(origem);
				var agora = clock.instant();
				var retencaoContato = agora.atZone(ZoneOffset.UTC).plusDays(properties.retentionDays()).toInstant();
				var retencaoConsentimento = properties.consentRetentionDays() == null ? null
						: agora.atZone(ZoneOffset.UTC).plusDays(properties.consentRetentionDays()).toInstant();
				var contato = SolicitacaoContato.criar(keyHash, payloadHash, command.nome(), command.sobrenome(),
						command.localizacao(), command.email(), command.telefone(), command.perfil(), command.motivo(),
						command.mensagem(), command.produtos(), command.versaoAviso(), FINALIDADE, agora,
						retencaoContato, retencaoConsentimento);
				contato = repository.saveAndFlush(contato);
				auditoriaService.registrar(null, "solicitacao_contato", contato.getId(), AcaoAuditoria.CRIAR,
						ResultadoAuditoria.SUCESSO, java.util.List.of("consentimento", "outbox", "status_atendimento"));
				metrics.contactCreated();
				return new ResultadoRecebimento(contato, false);
			}
		} catch (RuntimeException exception) {
			if (repository.findByIdempotenciaHash(keyHash).isEmpty()) rateLimiter.devolver(origem);
			throw exception;
		} finally {
			idempotencyLocks.remove(keyHash, lock);
		}
	}

	private static String canonicalizar(NovaSolicitacaoContato command) {
		String produtos = command.produtos().stream().map(SolicitacaoContatoService::normalizar)
				.sorted(Comparator.naturalOrder()).reduce((a, b) -> a + "\u001e" + b).orElse("");
		return String.join("\u001f", normalizar(command.nome()), normalizar(command.sobrenome()),
				normalizar(command.localizacao()), normalizar(command.email()).toLowerCase(Locale.ROOT),
				normalizar(command.telefone()), command.perfil().name(), command.motivo().name(), produtos,
				normalizar(command.mensagem()), Boolean.toString(command.consentimento()),
				normalizar(command.versaoAviso()));
	}

	private static String normalizar(String value) { return value == null ? "" : value.trim(); }
	private static String sha256(String value) {
		try { return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8))); }
		catch (NoSuchAlgorithmException exception) { throw new IllegalStateException("SHA-256 indisponível", exception); }
	}

	public record ResultadoRecebimento(SolicitacaoContato contato, boolean replay) {}
}
