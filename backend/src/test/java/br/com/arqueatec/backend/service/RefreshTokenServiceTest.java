package br.com.arqueatec.backend.service;

import br.com.arqueatec.backend.domain.auth.RefreshToken;
import br.com.arqueatec.backend.domain.auth.Usuario;
import br.com.arqueatec.backend.repository.RefreshTokenRepository;
import br.com.arqueatec.backend.security.AuthProperties;
import br.com.arqueatec.backend.security.InvalidRefreshTokenException;
import br.com.arqueatec.backend.security.JwtProperties;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Duration;
import java.time.Instant;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class RefreshTokenServiceTest {

	@Mock
	private RefreshTokenRepository repository;

	private RefreshTokenService service;

	private final Instant agora = Instant.parse("2026-09-07T06:00:00Z");

	@BeforeEach
	void setUp() {
		AuthProperties authProperties = new AuthProperties(12, false, null, null, 5, Duration.ofMinutes(15));
		JwtProperties jwtProperties = new JwtProperties("issuer", "audience", "current", "private", "public", null,
				Duration.ofMinutes(15), Duration.ofDays(7));
		service = new RefreshTokenService(repository, authProperties, jwtProperties);
	}

	@Test
	void deveGerarTokenOpacoEPersistirSomenteHashSha256() {
		Usuario usuario = Usuario.criar("admin@example.com", "hash");
		var issued = service.emitir(usuario, agora);

		assertThat(issued.token()).isNotBlank().isNotEqualTo(RefreshTokenService.hashToken(issued.token()));
		assertThat(issued.token()).hasSizeGreaterThan(40);
		var captor = org.mockito.ArgumentCaptor.forClass(RefreshToken.class);
		verify(repository).save(captor.capture());
		assertThat(captor.getValue().getTokenHash()).isEqualTo(RefreshTokenService.hashToken(issued.token()));
		assertThat(captor.getValue().getTokenHash()).doesNotContain(issued.token());
	}

	@Test
	void deveRotacionarUmaVezNaMesmaFamilia() {
		Usuario usuario = Usuario.criar("admin@example.com", "hash");
		String token = "refresh-original";
		UUID familia = UUID.randomUUID();
		RefreshToken entity = RefreshToken.criar(usuario, RefreshTokenService.hashToken(token), familia,
				agora.plus(Duration.ofDays(1)));
		when(repository.findByTokenHash(RefreshTokenService.hashToken(token))).thenReturn(java.util.Optional.of(entity));

		var rotated = service.rotacionar(token, agora);

		assertThat(rotated.usuario()).isSameAs(usuario);
		assertThat(rotated.familia()).isEqualTo(familia);
		assertThat(entity.estaConsumido()).isTrue();
		verify(repository).save(any(RefreshToken.class));
	}

	@Test
	void deveRevogarFamiliaQuandoTokenExpiradoOuReutilizado() {
		Usuario usuario = Usuario.criar("admin@example.com", "hash");
		String token = "refresh-expirado";
		UUID familia = UUID.randomUUID();
		RefreshToken expirado = RefreshToken.criar(usuario, RefreshTokenService.hashToken(token), familia,
				agora.minusSeconds(1));
		when(repository.findByTokenHash(RefreshTokenService.hashToken(token))).thenReturn(java.util.Optional.of(expirado));

		assertThatThrownBy(() -> service.rotacionar(token, agora)).isInstanceOf(InvalidRefreshTokenException.class);
		verify(repository).revogarFamilia(familia, agora, "REUSO_OU_TOKEN_INVALIDO");
	}

	@Test
	void deveRevogarFamiliaNoLogoutEIgnorarTokenAusente() {
		Usuario usuario = Usuario.criar("admin@example.com", "hash");
		String token = "refresh-logout";
		UUID familia = UUID.randomUUID();
		RefreshToken entity = RefreshToken.criar(usuario, RefreshTokenService.hashToken(token), familia,
				agora.plus(Duration.ofDays(1)));
		when(repository.findByTokenHash(RefreshTokenService.hashToken(token))).thenReturn(java.util.Optional.of(entity));

		service.revogar(token, agora);
		service.revogar("", agora);

		verify(repository).revogarFamilia(familia, agora, "LOGOUT");
	}
}
