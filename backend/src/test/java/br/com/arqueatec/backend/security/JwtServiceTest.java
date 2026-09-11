package br.com.arqueatec.backend.security;

import br.com.arqueatec.backend.config.PostgresIntegrationTest;
import br.com.arqueatec.backend.domain.auth.Role;
import br.com.arqueatec.backend.domain.auth.Usuario;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.test.context.ActiveProfiles;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** Testes do contrato criptográfico e da conversão estrita de roles. */
@SpringBootTest
@ActiveProfiles("test")
class JwtServiceTest extends PostgresIntegrationTest {

	@Autowired
	private JwtService jwtService;

	@Autowired
	private JwtProperties properties;

	@Autowired
	private JwtAuthenticationConverter authenticationConverter;

	@Test
	void deveEmitirClaimsPermitidasComRs256KidEJanelaDeQuinzeMinutos() {
		Usuario usuario = Usuario.criar("nao-deve-ir-para-claim@example.com", "hash-nao-serializado");
		usuario.adicionarRole(Role.ADMIN);
		Instant agora = Instant.now().minusSeconds(1).truncatedTo(ChronoUnit.SECONDS);

		String token = jwtService.emitirAccessToken(usuario, agora);
		Jwt jwt = jwtService.validar(token);

		assertThat(jwt.getHeaders()).containsEntry("alg", "RS256").containsEntry("kid", properties.keyId());
		assertThat(jwt.getClaims()).containsEntry("iss", properties.issuer());
		assertThat(jwt.getAudience()).containsExactly(properties.audience());
		assertThat(jwt.getSubject()).isEqualTo(usuario.getPublicId().toString());
		assertThat(jwt.getClaimAsStringList("roles")).containsExactly("ADMIN");
		assertThat(jwt.getExpiresAt()).isEqualTo(agora.plusSeconds(900));
		assertThat(jwt.getIssuedAt()).isEqualTo(agora);
		assertThat(jwt.getNotBefore()).isEqualTo(agora);
		assertThat(jwt.getClaimAsString("email")).isNull();
		assertThat(jwt.getClaims()).doesNotContainKeys("senha", "senhaHash", "password", "passwordHash");
	}

	@Test
	void deveRejeitarAssinaturaAlteradaETokenExpirado() {
		Usuario usuario = Usuario.criar("jwt@example.com", "hash-jwt");
		usuario.adicionarRole(Role.ADMIN);
		String token = jwtService.emitirAccessToken(usuario, Instant.now());
		int assinatura = token.lastIndexOf('.') + 1;
		char primeiro = token.charAt(assinatura);
		String alterado = token.substring(0, assinatura) + (primeiro == 'a' ? 'b' : 'a')
				+ token.substring(assinatura + 1);

		assertThatThrownBy(() -> jwtService.validar(alterado)).isInstanceOf(IllegalArgumentException.class);

		String expirado = jwtService.emitirAccessToken(usuario, Instant.now().minusSeconds(3600));
		assertThatThrownBy(() -> jwtService.validar(expirado)).isInstanceOf(IllegalArgumentException.class);
	}

	@Test
	void deveConcederSomenteRoleAdminConhecida() {
		Instant agora = Instant.now();
		Jwt jwt = Jwt.withTokenValue("fixture")
				.headers(headers -> headers.putAll(Map.of("alg", "RS256", "kid", properties.keyId())))
				.subject("public-id")
				.issuedAt(agora)
				.expiresAt(agora.plusSeconds(900))
				.claim("roles", List.of("ADMIN", "EDITOR", 42))
				.build();

		var authentication = authenticationConverter.convert(jwt);
		assertThat(authentication.getAuthorities()).extracting(authority -> authority.getAuthority())
				.containsExactly("ROLE_ADMIN");

		Jwt semRoles = Jwt.withTokenValue("fixture-sem-role")
				.header("alg", "RS256")
				.subject("public-id")
				.issuedAt(agora)
				.expiresAt(agora.plusSeconds(900))
				.build();
		assertThat(authenticationConverter.convert(semRoles).getAuthorities()).isEmpty();
	}
}
