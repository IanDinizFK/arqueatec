package br.com.arqueatec.backend.service;

import br.com.arqueatec.backend.domain.auth.Usuario;
import br.com.arqueatec.backend.repository.UsuarioRepository;
import br.com.arqueatec.backend.security.InvalidCredentialsException;
import br.com.arqueatec.backend.security.JwtService;
import br.com.arqueatec.backend.observability.OperationalMetrics;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Objects;

/** Autentica usuários locais e orquestra a emissão do par de tokens. */
@Service
public class AuthService {

	private static final String DUMMY_PASSWORD_HASH = "$2a$12$C6UzMDM.H6dfI/f/IKcEe.VXv9qjNqS3r8Q3f4P6iQj8K1J5tR0Q2";

	private final UsuarioRepository usuarioRepository;
	private final PasswordEncoder passwordEncoder;
	private final JwtService jwtService;
	private final RefreshTokenService refreshTokenService;
	private final OperationalMetrics metrics;

	public AuthService(UsuarioRepository usuarioRepository, PasswordEncoder passwordEncoder,
			JwtService jwtService, RefreshTokenService refreshTokenService, OperationalMetrics metrics) {
		this.usuarioRepository = Objects.requireNonNull(usuarioRepository, "usuarioRepository");
		this.passwordEncoder = Objects.requireNonNull(passwordEncoder, "passwordEncoder");
		this.jwtService = Objects.requireNonNull(jwtService, "jwtService");
		this.refreshTokenService = Objects.requireNonNull(refreshTokenService, "refreshTokenService");
		this.metrics = Objects.requireNonNull(metrics, "metrics");
	}

	@Transactional
	public AuthenticationResult autenticar(String email, String senha, Instant agora) {
		String emailNormalizado = normalizarEmail(email);
		String senhaInformada = senha == null ? "" : senha;
		Usuario usuario = usuarioRepository.findByEmailAndAtivoIsTrueAndExcluidoEmIsNull(emailNormalizado).orElse(null);
		boolean senhaValida = passwordEncoder.matches(senhaInformada,
				usuario == null ? DUMMY_PASSWORD_HASH : usuario.getSenhaHash());
		if (usuario == null || !usuario.isAtivo() || !senhaValida) {
			metrics.authFailure();
			throw new InvalidCredentialsException();
		}
		usuario.registrarLogin(Objects.requireNonNull(agora, "agora"));
		usuarioRepository.save(usuario);
		String accessToken = jwtService.emitirAccessToken(usuario, agora);
		RefreshTokenService.IssuedRefreshToken refresh = refreshTokenService.emitir(usuario, agora);
		metrics.authSuccess();
		return new AuthenticationResult(usuario, accessToken, jwtService.expiracaoAccessToken(agora), refresh.expiraEm(), refresh.token());
	}

	private static String normalizarEmail(String email) {
		if (email == null || email.isBlank()) {
			throw new InvalidCredentialsException();
		}
		return Usuario.normalizarEmail(email);
	}

	public record AuthenticationResult(Usuario usuario, String accessToken, Instant accessExpiraEm,
			Instant refreshExpiraEm, String refreshToken) {
		public AuthenticationResult {
			Objects.requireNonNull(usuario, "usuario");
			Objects.requireNonNull(accessToken, "accessToken");
			Objects.requireNonNull(accessExpiraEm, "accessExpiraEm");
			Objects.requireNonNull(refreshExpiraEm, "refreshExpiraEm");
			Objects.requireNonNull(refreshToken, "refreshToken");
		}
	}
}
