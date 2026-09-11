package br.com.arqueatec.backend.security;

import org.springframework.stereotype.Service;
import br.com.arqueatec.backend.observability.OperationalMetrics;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Duration;
import java.time.Instant;
import java.util.Objects;
import java.util.concurrent.ConcurrentHashMap;

/** Limitação local de tentativas sem manter e-mail ou IP bruto em memória/observabilidade. */
@Service
public class LoginRateLimitService {

	private final AuthProperties properties;
	private final ConcurrentHashMap<String, AttemptWindow> windows = new ConcurrentHashMap<>();
	private final OperationalMetrics metrics;

	public LoginRateLimitService(AuthProperties properties, OperationalMetrics metrics) {
		this.properties = Objects.requireNonNull(properties, "properties");
		this.metrics = Objects.requireNonNull(metrics, "metrics");
	}

	/** Reserva uma tentativa na janela; retorna false quando o limite já foi alcançado. */
	public boolean permitir(String identificador, Instant agora) {
		String chave = chaveAnonima(identificador);
		Instant instante = Objects.requireNonNull(agora, "agora");
		Duration janela = properties.loginRateLimitWindow();
		boolean[] permitido = {false};
		windows.compute(chave, (ignored, atual) -> {
			AttemptWindow janelaAtual = atual;
			if (janelaAtual == null || !janelaAtual.inicio().plus(janela).isAfter(instante)) {
				permitido[0] = true;
				return new AttemptWindow(instante, 1);
			}
			if (janelaAtual.tentativas() >= properties.maxLoginAttempts()) {
				return janelaAtual;
			}
			permitido[0] = true;
			return new AttemptWindow(janelaAtual.inicio(), janelaAtual.tentativas() + 1);
		});
		return permitido[0];
	}

	public void registrarSucesso(String identificador) {
		windows.remove(chaveAnonima(identificador));
	}

	public void exigirPermissao(String identificador, Instant agora) {
		if (!permitir(identificador, agora)) {
			metrics.authBlocked();
			throw new LoginRateLimitExceededException();
		}
	}

	static String chaveAnonima(String valor) {
		if (valor == null || valor.isBlank()) {
			return "anonymous";
		}
		try {
			byte[] digest = MessageDigest.getInstance("SHA-256")
					.digest(valor.trim().toLowerCase(java.util.Locale.ROOT).getBytes(StandardCharsets.UTF_8));
			StringBuilder result = new StringBuilder(digest.length * 2);
			for (byte item : digest) {
				result.append(Character.forDigit((item >>> 4) & 0x0f, 16));
				result.append(Character.forDigit(item & 0x0f, 16));
			}
			return result.toString();
		} catch (NoSuchAlgorithmException exception) {
			throw new IllegalStateException("SHA-256 indisponível", exception);
		}
	}

	private record AttemptWindow(Instant inicio, int tentativas) {
	}
}
