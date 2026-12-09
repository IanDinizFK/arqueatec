package br.com.arqueatec.backend.service;

import br.com.arqueatec.backend.domain.auth.Role;
import br.com.arqueatec.backend.domain.auth.Usuario;
import br.com.arqueatec.backend.repository.UsuarioRepository;
import br.com.arqueatec.backend.security.InvalidCredentialsException;
import br.com.arqueatec.backend.security.JwtService;
import br.com.arqueatec.backend.observability.OperationalMetrics;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.Instant;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

	@Mock
	private UsuarioRepository usuarioRepository;

	@Mock
	private PasswordEncoder passwordEncoder;

	@Mock
	private JwtService jwtService;

	@Mock
	private RefreshTokenService refreshTokenService;

	@Mock
	private OperationalMetrics metrics;

	@Test
	void deveAutenticarEmailNormalizadoEEmitirParDeTokens() {
		Usuario usuario = Usuario.criar("admin@example.com", "hash-bcrypt");
		usuario.adicionarRole(Role.ADMIN);
		Instant agora = Instant.parse("2026-09-07T06:00:00Z");
		when(usuarioRepository.findByEmailAndAtivoIsTrueAndExcluidoEmIsNull("admin@example.com"))
				.thenReturn(Optional.of(usuario));
		when(passwordEncoder.matches("segredo", "hash-bcrypt")).thenReturn(true);
		when(jwtService.emitirAccessToken(usuario, agora)).thenReturn("access.jwt");
		when(jwtService.expiracaoAccessToken(agora)).thenReturn(agora.plusSeconds(900));
		when(refreshTokenService.emitir(usuario, agora)).thenReturn(new RefreshTokenService.IssuedRefreshToken(
				"refresh.opaque", agora.plusSeconds(604800), java.util.UUID.randomUUID()));

		AuthService.AuthenticationResult result = new AuthService(usuarioRepository, passwordEncoder, jwtService,
				refreshTokenService, metrics).autenticar(" Admin@Example.COM ", "segredo", agora);

		assertThat(result.accessToken()).isEqualTo("access.jwt");
		assertThat(result.refreshToken()).isEqualTo("refresh.opaque");
		assertThat(result.usuario()).isSameAs(usuario);
		assertThat(result.accessExpiraEm()).isEqualTo(agora.plusSeconds(900));
		verify(usuarioRepository).save(usuario);
	}

	@Test
	void deveRejeitarCredencialInvalidaSemEnumerarUsuario() {
		when(usuarioRepository.findByEmailAndAtivoIsTrueAndExcluidoEmIsNull("ausente@example.com"))
				.thenReturn(Optional.empty());
		when(passwordEncoder.matches(any(), any())).thenReturn(false);

		assertThatThrownBy(() -> new AuthService(usuarioRepository, passwordEncoder, jwtService, refreshTokenService, metrics)
				.autenticar("ausente@example.com", "qualquer", Instant.now()))
				.isInstanceOf(InvalidCredentialsException.class);
		verify(jwtService, never()).emitirAccessToken(any(), any());
		verify(refreshTokenService, never()).emitir(any(), any());
	}

	@Test
	void deveRejeitarUsuarioInativoMesmoComSenhaCorreta() {
		Usuario usuario = Usuario.criar("inativo@example.com", "hash-bcrypt");
		usuario.desativar(99L);
		when(usuarioRepository.findByEmailAndAtivoIsTrueAndExcluidoEmIsNull("inativo@example.com"))
				.thenReturn(Optional.of(usuario));
		when(passwordEncoder.matches("segredo", "hash-bcrypt")).thenReturn(true);

		assertThatThrownBy(() -> new AuthService(usuarioRepository, passwordEncoder, jwtService, refreshTokenService, metrics)
				.autenticar("inativo@example.com", "segredo", Instant.now()))
				.isInstanceOf(InvalidCredentialsException.class);
	}
}
