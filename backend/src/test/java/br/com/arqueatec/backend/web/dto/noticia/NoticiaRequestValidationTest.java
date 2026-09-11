package br.com.arqueatec.backend.web.dto.noticia;

import br.com.arqueatec.backend.domain.noticia.EstadoEditorial;
import jakarta.validation.Validation;
import jakarta.validation.Validator;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

import static org.assertj.core.api.Assertions.assertThat;

class NoticiaRequestValidationTest {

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
	void deveAceitarCriacaoValidaComCaminhoInternoEAlt() {
		CriarNoticiaRequest request = novaCriacao("/tecnologia/nofire", UUID.randomUUID(), "Imagem do produto");

		assertThat(camposComViolacao(request)).isEmpty();
		assertThat(request.estado()).isEqualTo(EstadoEditorial.RASCUNHO);
		assertThat(request.ordem()).isZero();
	}

	@Test
	void deveRejeitarSlugMaiusculoTextosAcimaDoLimiteEUrlInsegura() {
		CriarNoticiaRequest request = new CriarNoticiaRequest(
				"Noticia-Invalida", "tag", "t".repeat(201), "resumo", "conteudo",
				Instant.now(), null, null, "javascript:alert(1)", 0, EstadoEditorial.RASCUNHO);

		assertThat(camposComViolacao(request)).contains("slug", "titulo", "destinoValido");
	}

	@Test
	void deveExigirAltQuandoImagemForAssociadaEImpedirAltIsolado() {
		CriarNoticiaRequest semAlt = novaCriacao("/noticia", UUID.randomUUID(), null);
		CriarNoticiaRequest altSemImagem = novaCriacao("/noticia", null, "alt sem imagem");

		assertThat(camposComViolacao(semAlt)).contains("imagemAltValido");
		assertThat(camposComViolacao(altSemImagem)).contains("imagemAltValido");
	}

	@Test
	void deveExigirVersaoNaoNegativaNaAlteracaoEEstadoNoPatch() {
		AtualizarNoticiaRequest update = new AtualizarNoticiaRequest(
				"slug-valido", "tag", "titulo", "resumo", "conteudo", null,
				null, null, null, 0, EstadoEditorial.RASCUNHO, -1L);
		AtualizarEstadoNoticiaRequest state = new AtualizarEstadoNoticiaRequest(null, null);

		assertThat(camposComViolacao(update)).contains("versao");
		assertThat(camposComViolacao(state)).contains("estado", "versao");
	}

	@Test
	void deveAceitarHttpsSemCredenciais() {
		CriarNoticiaRequest request = novaCriacao("https://arqueatec.com.br/noticia", null, null);

		assertThat(camposComViolacao(request)).doesNotContain("destino", "destinoValido");
		assertThat(NoticiaRequestValidation.destinoPermitido("https://usuario:senha@arqueatec.com.br"))
				.isFalse();
	}

	private static CriarNoticiaRequest novaCriacao(String destino, UUID imagemPublicId, String imagemAlt) {
		return new CriarNoticiaRequest("noticia-valida", "tag", "Título", "Resumo", "Conteúdo",
				Instant.now(), imagemPublicId, imagemAlt, destino, 0, EstadoEditorial.RASCUNHO);
	}

	private static Set<String> camposComViolacao(Object request) {
		return validator.validate(request).stream()
				.map(violation -> violation.getPropertyPath().toString())
				.collect(Collectors.toSet());
	}
}
