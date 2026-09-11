package br.com.arqueatec.backend.service;

import br.com.arqueatec.backend.domain.auth.Role;
import br.com.arqueatec.backend.domain.auth.Usuario;
import br.com.arqueatec.backend.repository.UsuarioRepository;
import br.com.arqueatec.backend.security.AuthProperties;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Objects;
import java.util.concurrent.atomic.AtomicBoolean;

/** Provisiona o primeiro administrador somente quando explicitamente habilitado por secrets externos. */
@Service
public class AdminBootstrapService {

	private static final String BOOTSTRAP_PROBE = "bootstrap-hash-validation";

	private final UsuarioRepository usuarioRepository;
	private final AuthProperties authProperties;
	private final PasswordEncoder passwordEncoder;
	private final AtomicBoolean executado = new AtomicBoolean();

	public AdminBootstrapService(UsuarioRepository usuarioRepository, AuthProperties authProperties,
			PasswordEncoder passwordEncoder) {
		this.usuarioRepository = Objects.requireNonNull(usuarioRepository, "usuarioRepository");
		this.authProperties = Objects.requireNonNull(authProperties, "authProperties");
		this.passwordEncoder = Objects.requireNonNull(passwordEncoder, "passwordEncoder");
	}

	@EventListener(ApplicationReadyEvent.class)
	public void aoAplicacaoPronta() {
		provisionarSeNecessario();
	}

	@Transactional
	public boolean provisionarSeNecessario() {
		if (!authProperties.bootstrapEnabled() || executado.get()) {
			return false;
		}
		if (usuarioRepository.count() > 0) {
			executado.set(true);
			return false;
		}
		String email = validarEmail(authProperties.bootstrapAdminEmail());
		String hash = validarHash(authProperties.bootstrapAdminPasswordHash());
		Usuario admin = Usuario.criar(email, hash);
		admin.adicionarRole(Role.ADMIN);
		try {
			usuarioRepository.saveAndFlush(admin);
			executado.set(true);
			return true;
		} catch (DataIntegrityViolationException exception) {
			// Outra instância pode ter provisionado o primeiro usuário entre count e insert.
			executado.set(true);
			return false;
		}
	}

	private String validarHash(String hash) {
		if (hash == null || hash.isBlank()) {
			throw new IllegalStateException("Hash BCrypt do bootstrap ausente");
		}
		String normalizado = hash.trim();
		try {
			// A comparação força o PasswordEncoder configurado a rejeitar formatos ilegais.
			passwordEncoder.matches(BOOTSTRAP_PROBE, normalizado);
		} catch (IllegalArgumentException exception) {
			throw new IllegalStateException("Hash BCrypt do bootstrap inválido", exception);
		}
		if (!normalizado.matches("^\\$2[aby]\\$([0-9]{2})\\$[./A-Za-z0-9]{53}$")) {
			throw new IllegalStateException("Hash BCrypt do bootstrap inválido");
		}
		int custo = Integer.parseInt(normalizado.substring(4, 6));
		if (custo < 4 || custo > 31) {
			throw new IllegalStateException("Custo BCrypt do bootstrap inválido");
		}
		return normalizado;
	}

	private static String validarEmail(String email) {
		if (email == null || !email.matches("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$")) {
			throw new IllegalStateException("E-mail do bootstrap inválido");
		}
		return Usuario.normalizarEmail(email);
	}
}
