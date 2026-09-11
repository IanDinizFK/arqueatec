package br.com.arqueatec.backend.service;

import br.com.arqueatec.backend.config.PostgresIntegrationTest;
import br.com.arqueatec.backend.domain.auth.RefreshToken;
import br.com.arqueatec.backend.domain.auth.Usuario;
import br.com.arqueatec.backend.repository.RefreshTokenRepository;
import br.com.arqueatec.backend.repository.UsuarioRepository;
import br.com.arqueatec.backend.security.InvalidRefreshTokenException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.fail;

/** Prova que o lock pessimista permite somente uma rotação do mesmo refresh. */
@SpringBootTest
@ActiveProfiles("test")
class RefreshTokenConcurrencyIT extends PostgresIntegrationTest {

	@Autowired
	private UsuarioRepository usuarioRepository;

	@Autowired
	private RefreshTokenRepository refreshTokenRepository;

	@Autowired
	private RefreshTokenService refreshTokenService;

	@Autowired
	private PlatformTransactionManager transactionManager;

	@BeforeEach
	void limparDados() {
		refreshTokenRepository.deleteAll();
		usuarioRepository.deleteAll();
	}

	@Test
	void devePermitirUmaUnicaRotacaoERevogarFamiliaNoReusoConcorrente() throws Exception {
		Usuario usuario = usuarioRepository.saveAndFlush(Usuario.criar("concorrencia@example.com", "hash"));
		Instant agora = Instant.now().minusSeconds(1);
		RefreshTokenService.IssuedRefreshToken original = refreshTokenService.emitir(usuario, agora);

		ExecutorService executor = Executors.newFixedThreadPool(2);
		try {
			List<Callable<Outcome>> chamadas = List.of(
					() -> rotacionar(original.token(), agora),
					() -> rotacionar(original.token(), agora));
			List<Future<Outcome>> resultados = executor.invokeAll(chamadas);
			List<Outcome> outcomes = new ArrayList<>();
			for (Future<Outcome> resultado : resultados) {
				try {
					outcomes.add(resultado.get());
				} catch (ExecutionException exception) {
					if (exception.getCause() instanceof InvalidRefreshTokenException) {
						outcomes.add(Outcome.INVALID);
					} else {
						fail("Falha inesperada na rotação concorrente", exception.getCause());
					}
				}
			}

			assertThat(outcomes).containsExactlyInAnyOrder(Outcome.SUCCESS, Outcome.INVALID);
			TransactionTemplate transaction = new TransactionTemplate(transactionManager);
			transaction.executeWithoutResult(status -> {
				RefreshToken persisted = refreshTokenRepository.findByTokenHash(
						RefreshTokenService.hashToken(original.token())).orElseThrow();
				assertThat(persisted.estaConsumido()).isTrue();
				assertThat(refreshTokenRepository.findAllByFamilia(original.familia()))
						.allSatisfy(token -> assertThat(token.estaRevogado()).isTrue());
			});
		} finally {
			executor.shutdownNow();
		}
	}

	private Outcome rotacionar(String token, Instant agora) {
		try {
			refreshTokenService.rotacionar(token, agora);
			return Outcome.SUCCESS;
		} catch (InvalidRefreshTokenException exception) {
			return Outcome.INVALID;
		}
	}

	private enum Outcome {
		SUCCESS,
		INVALID
	}
}
