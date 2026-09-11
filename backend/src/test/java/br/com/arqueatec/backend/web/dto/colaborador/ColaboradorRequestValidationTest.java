package br.com.arqueatec.backend.web.dto.colaborador;

import br.com.arqueatec.backend.domain.noticia.EstadoEditorial;
import jakarta.validation.Validation;
import jakarta.validation.Validator;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;

import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

import static org.assertj.core.api.Assertions.assertThat;

class ColaboradorRequestValidationTest {

	private static Validator validator;
	private static jakarta.validation.ValidatorFactory validatorFactory;

	@BeforeAll
	static void iniciarValidator() {
		validatorFactory = Validation.buildDefaultValidatorFactory();
		validator = validatorFactory.getValidator();
	}

	@AfterAll
	static void fecharValidator() {
		validatorFactory.close();
	}

	@Test
	void deveAceitarCriacaoDeRascunhoEAplicarPadroes() {
		CriarColaboradorRequest request = new CriarColaboradorRequest(
				" colaborador-valido ", "Nome válido", "Função válida", null, null,
				null, null, null, null, false, null, null);

		assertThat(camposComViolacao(request)).isEmpty();
		assertThat(request.slug()).isEqualTo("colaborador-valido");
		assertThat(request.ordem()).isZero();
		assertThat(request.estado()).isEqualTo(EstadoEditorial.RASCUNHO);
	}

	@Test
	void deveAceitarPublicacaoComGateCompleto() {
		CriarColaboradorRequest request = requestPublicacao(true, 2, EstadoEditorial.PUBLICADO);

		assertThat(camposComViolacao(request)).isEmpty();
	}

	@Test
	void deveRejeitarPerfilImagemUrlPosicaoEOrdemInvalidos() {
		CriarColaboradorRequest request = new CriarColaboradorRequest(
				"Colaborador Inválido", "n".repeat(201), "Função", null, null,
				UUID.randomUUID(), null, "top; color:red", "http://exemplo.com", false, -1, null);

		assertThat(camposComViolacao(request)).contains("slug", "nome", "imagemAltValido",
				"urlSocial", "urlSocialValido", "posicaoImagem", "ordem");
	}

	@Test
	void deveRejeitarPublicacaoSemAutorizacaoOuImagem() {
		CriarColaboradorRequest semAutorizacao = requestPublicacao(false, 0, EstadoEditorial.PUBLICADO);
		CriarColaboradorRequest semImagem = new CriarColaboradorRequest(
				"colaborador-valido", "Nome", "Função", null, null, null, null, null, null,
				true, 0, EstadoEditorial.PUBLICADO);

		assertThat(camposComViolacao(semAutorizacao)).contains("publicacaoValida");
		assertThat(camposComViolacao(semImagem)).contains("publicacaoValida");
	}

	@Test
	void deveExigirVersaoNaoNegativaEEstadoNoPatch() {
		AtualizarColaboradorRequest update = new AtualizarColaboradorRequest(
				"colaborador-valido", "Nome", "Função", null, null, null, null, null, null,
				false, 0, -1L);
		AtualizarEstadoColaboradorRequest state = new AtualizarEstadoColaboradorRequest(null, null);

		assertThat(camposComViolacao(update)).contains("versao");
		assertThat(camposComViolacao(state)).contains("estado", "versao");
	}

	private static CriarColaboradorRequest requestPublicacao(boolean autorizada, int ordem,
			EstadoEditorial estado) {
		return new CriarColaboradorRequest("colaborador-valido", "Nome", "Função", "Credenciais",
				"Biografia", UUID.randomUUID(), "Retrato profissional", "top center",
				"https://arqueatec.com.br/perfil", autorizada, ordem, estado);
	}

	private static Set<String> camposComViolacao(Object request) {
		return validator.validate(request).stream()
				.map(violation -> violation.getPropertyPath().toString())
				.collect(Collectors.toSet());
	}
}
