package br.com.arqueatec.backend.web.dto.colaborador;

import br.com.arqueatec.backend.domain.colaborador.Colaborador;
import br.com.arqueatec.backend.domain.imagem.Imagem;
import br.com.arqueatec.backend.domain.noticia.EstadoEditorial;
import org.junit.jupiter.api.Test;
import org.springframework.data.domain.PageImpl;

import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class ColaboradorMapperTest {

	private final ColaboradorMapper mapper = new ColaboradorMapper();

	@Test
	void deveMapearRespostaPublicaSemAutorizacaoNemCamposInternos() {
		UUID imagemPublicId = UUID.randomUUID();
		Colaborador colaborador = colaboradorPublicado(imagemPublicId);

		PublicColaboradorResponse response = mapper.toPublicResponse(colaborador);

		assertThat(response.publicId()).isEqualTo(colaborador.getPublicId());
		assertThat(response.slug()).isEqualTo("colaborador-aprovado");
		assertThat(response.nome()).isEqualTo("Nome aprovado");
		assertThat(response.imagemUrl()).isEqualTo("/api/v1/public/imagens/" + imagemPublicId);
		assertThat(response.posicaoImagem()).isEqualTo("top center");
		assertThat(PublicColaboradorResponse.class.getDeclaredFields())
				.noneMatch(field -> field.getName().matches(".*(autoriz|estado|versao|storage|criad|atualiz|exclu|autor).*"));
	}

	@Test
	void deveMapearRespostaAdministrativaSemAutoriaExclusaoOuStorage() {
		Colaborador colaborador = colaboradorPublicado(UUID.randomUUID());

		AdminColaboradorResponse response = mapper.toAdminResponse(colaborador);

		assertThat(response.publicacaoAutorizada()).isTrue();
		assertThat(response.estado()).isEqualTo(EstadoEditorial.PUBLICADO);
		assertThat(response.versao()).isZero();
		assertThat(response.imagemPublicId()).isEqualTo(colaborador.getImagem().getPublicId());
		assertThat(AdminColaboradorResponse.class.getDeclaredFields())
				.noneMatch(field -> field.getName().matches(".*(storage|criad|atualiz|exclu|autor).*"));
	}

	@Test
	void deveConverterPaginasPublicaEAdministrativaComTipoTipado() {
		Colaborador colaborador = colaboradorPublicado(UUID.randomUUID());

		ColaboradorPageResponse<PublicColaboradorResponse> publicPage = mapper.toPublicPage(
				new PageImpl<>(List.of(colaborador)));
		ColaboradorPageResponse<AdminColaboradorResponse> adminPage = mapper.toAdminPage(
				new PageImpl<>(List.of(colaborador)));

		assertThat(publicPage.content()).singleElement().satisfies(item ->
				assertThat(item.slug()).isEqualTo("colaborador-aprovado"));
		assertThat(adminPage.content()).singleElement().satisfies(item ->
				assertThat(item.estado()).isEqualTo(EstadoEditorial.PUBLICADO));
		assertThat(publicPage.totalElements()).isOne();
		assertThat(adminPage.totalElements()).isOne();
	}

	@Test
	void deveFalharComAgregadoOuPaginaAusente() {
		assertThatThrownBy(() -> mapper.toPublicResponse(null)).isInstanceOf(NullPointerException.class);
		assertThatThrownBy(() -> mapper.toAdminPage(null)).isInstanceOf(NullPointerException.class);
	}

	private static Colaborador colaboradorPublicado(UUID imagemPublicId) {
		Imagem imagem = imagemPublicId == null ? null : Imagem.criar(imagemPublicId,
				imagemPublicId + ".png", "image/png", 1, 1, 1, "a".repeat(64), null);
		return Colaborador.criar(UUID.randomUUID(), "colaborador-aprovado", "Nome aprovado",
				"Função aprovada", "Credenciais", "Biografia aprovada", imagem,
				imagem == null ? null : "Imagem aprovada", "top center",
				"https://arqueatec.com.br/perfil", true, EstadoEditorial.PUBLICADO, 3, null);
	}
}
