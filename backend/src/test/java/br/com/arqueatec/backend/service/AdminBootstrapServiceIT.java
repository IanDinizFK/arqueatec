package br.com.arqueatec.backend.service;

import br.com.arqueatec.backend.config.PostgresIntegrationTest;
import br.com.arqueatec.backend.domain.auth.Role;
import br.com.arqueatec.backend.domain.auth.Usuario;
import br.com.arqueatec.backend.repository.RefreshTokenRepository;
import br.com.arqueatec.backend.repository.UsuarioRepository;
import br.com.arqueatec.backend.security.AuthProperties;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;

import java.time.Duration;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** Garante que o primeiro administrador só nasce por bootstrap explícito e válido. */
@SpringBootTest
@ActiveProfiles("test")
class AdminBootstrapServiceIT extends PostgresIntegrationTest {

	@Autowired
	private UsuarioRepository usuarioRepository;

	@Autowired
	private RefreshTokenRepository refreshTokenRepository;

	@Autowired
	private PasswordEncoder passwordEncoder;

	@BeforeEach
	void limparDados() {
		refreshTokenRepository.deleteAll();
		usuarioRepository.deleteAll();
	}

	@Test
	void deveCriarUmAdminESerIdempotente() {
		AdminBootstrapService service = service(true, "bootstrap@example.com", passwordEncoder.encode("segredo"));

		assertThat(service.provisionarSeNecessario()).isTrue();
		assertThat(service.provisionarSeNecessario()).isFalse();
		assertThat(usuarioRepository.count()).isEqualTo(1);
		Usuario admin = usuarioRepository.findByEmailAndAtivoIsTrueAndExcluidoEmIsNull("bootstrap@example.com")
				.orElseThrow();
		assertThat(admin.getRoles()).extracting(role -> role.getRole()).containsExactly(Role.ADMIN);
		assertThat(admin.getSenhaHash()).doesNotContain("segredo");
	}

	@Test
	void deveIgnorarFlagDesligadaESegredoAusente() {
		AdminBootstrapService service = service(false, null, null);

		assertThat(service.provisionarSeNecessario()).isFalse();
		assertThat(usuarioRepository.count()).isZero();
	}

	@Test
	void deveRejeitarHashQueNaoSejaBcrypt() {
		AdminBootstrapService service = service(true, "bootstrap@example.com", "plain-password");

		assertThatThrownBy(service::provisionarSeNecessario)
				.isInstanceOf(IllegalStateException.class)
				.hasMessageContaining("Hash BCrypt");
		assertThat(usuarioRepository.count()).isZero();
	}

	@Test
	void devePreservarTabelaPreviamentePopulada() {
		usuarioRepository.saveAndFlush(Usuario.criar("ja-existente@example.com", "hash-existente"));
		AdminBootstrapService service = service(true, "bootstrap@example.com", passwordEncoder.encode("segredo"));

		assertThat(service.provisionarSeNecessario()).isFalse();
		assertThat(usuarioRepository.count()).isEqualTo(1);
	}

	private AdminBootstrapService service(boolean enabled, String email, String hash) {
		AuthProperties properties = new AuthProperties(12, enabled, email, hash, 5, Duration.ofMinutes(15));
		return new AdminBootstrapService(usuarioRepository, properties, passwordEncoder);
	}
}
