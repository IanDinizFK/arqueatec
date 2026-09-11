package br.com.arqueatec.backend.repository;

import br.com.arqueatec.backend.config.PostgresIntegrationTest;
import br.com.arqueatec.backend.domain.auth.Role;
import br.com.arqueatec.backend.domain.auth.Usuario;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** Evidências das constraints e do armazenamento mínimo da autenticação. */
@SpringBootTest
@ActiveProfiles("test")
class AuthPersistenceIT extends PostgresIntegrationTest {

	@Autowired
	private UsuarioRepository usuarioRepository;

	@Autowired
	private RefreshTokenRepository refreshTokenRepository;

	@Autowired
	private JdbcTemplate jdbcTemplate;

	@Test
	@Transactional
	void devePersistirUsuarioRoleERefreshSomenteComHash() {
		Usuario usuario = Usuario.criar(" Admin@Example.COM ", "$2a$12$hash-de-fixture");
		usuario.adicionarRole(Role.ADMIN);
		usuario = usuarioRepository.saveAndFlush(usuario);

		String tokenEmTexto = "refresh-em-texto-nao-persistido";
		String hash = br.com.arqueatec.backend.service.RefreshTokenService.hashToken(tokenEmTexto);
		var refresh = br.com.arqueatec.backend.domain.auth.RefreshToken.criar(
				usuario, hash, UUID.randomUUID(), Instant.now().plusSeconds(3600));
		refreshTokenRepository.saveAndFlush(refresh);

		assertThat(usuarioRepository.findByEmailAndAtivoIsTrueAndExcluidoEmIsNull("admin@example.com"))
				.isPresent()
				.get()
				.satisfies(found -> {
					assertThat(found.getEmail()).isEqualTo("admin@example.com");
					assertThat(found.getRoles()).extracting(role -> role.getRole()).containsExactly(Role.ADMIN);
				});
		assertThat(refreshTokenRepository.findByTokenHash(hash)).isPresent();
		assertThat(jdbcTemplate.queryForObject(
				"select btrim(ek_token_hash) from tb_refresh_tokens where ek_token_hash = ?",
				String.class, hash)).isEqualTo(hash);
		assertThat(jdbcTemplate.queryForObject(
				"select count(*) from tb_refresh_tokens where ek_token_hash = ?",
				Integer.class, tokenEmTexto)).isZero();
	}

	@Test
	@Transactional
	void deveImpedirDuplicidadeDeEmail() {
		usuarioRepository.saveAndFlush(Usuario.criar("unico@example.com", "hash-1"));
		assertThatThrownBy(() -> usuarioRepository.saveAndFlush(Usuario.criar("unico@example.com", "hash-2")))
				.isInstanceOf(DataIntegrityViolationException.class);
	}

	@Test
	@Transactional
	void deveImpedirRoleDuplicada() {
		Usuario usuario = Usuario.criar("role@example.com", "hash-role");
		usuario.adicionarRole(Role.ADMIN);
		usuario.adicionarRole(Role.ADMIN);
		assertThatThrownBy(() -> usuarioRepository.saveAndFlush(usuario))
				.isInstanceOf(DataIntegrityViolationException.class);
	}

	@Test
	@Transactional
	void deveImpedirRoleDesconhecida() {
		Usuario usuario = usuarioRepository.saveAndFlush(Usuario.criar("role-invalida@example.com", "hash-role"));
		assertThatThrownBy(() -> jdbcTemplate.update(
				"insert into tb_usuario_roles (fk_usuario_id, ds_role, created_at, updated_at) values (?, ?, now(), now())",
				usuario.getId(), "EDITOR"))
				.isInstanceOf(DataIntegrityViolationException.class);
	}

	@Test
	@Transactional
	void deveImpedirForeignKeyOrfa() {
		assertThatThrownBy(() -> jdbcTemplate.update(
				"insert into tb_usuario_roles (fk_usuario_id, ds_role, created_at, updated_at) values (?, ?, now(), now())",
				Long.MAX_VALUE, "ADMIN"))
				.isInstanceOf(DataIntegrityViolationException.class);
	}

	@Test
	void deveCriarIndicesDeConsultaEExpiracao() {
		var indices = jdbcTemplate.queryForList(
				"select indexname from pg_indexes where tablename in ('tb_usuario_roles', 'tb_refresh_tokens')",
				String.class);
		assertThat(indices).contains("idx_usuario_roles_usuario", "idx_refresh_tokens_usuario",
				"idx_refresh_tokens_familia", "idx_refresh_tokens_expiracao");
	}
}
