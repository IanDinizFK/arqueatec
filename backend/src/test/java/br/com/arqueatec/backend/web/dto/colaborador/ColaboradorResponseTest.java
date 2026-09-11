package br.com.arqueatec.backend.web.dto.colaborador;

import br.com.arqueatec.backend.domain.noticia.EstadoEditorial;
import org.junit.jupiter.api.Test;
import org.springframework.data.domain.PageImpl;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class ColaboradorResponseTest {

	@Test
	void deveManterProjecaoPublicaSemAutorizacaoOuCamposInternos() {
		PublicColaboradorResponse response = new PublicColaboradorResponse(UUID.randomUUID(), "colaborador",
				"Nome", "Função", "Credenciais", "Biografia", "/api/v1/public/imagens/1",
				"Alt contextual", "top center", "https://arqueatec.com.br", 1);

		assertThat(response.nome()).isEqualTo("Nome");
		assertThat(PublicColaboradorResponse.class.getDeclaredFields())
				.noneMatch(field -> field.getName().matches(".*(autoriz|estado|versao|storage|criad|atualiz|exclu|autor).*"));
	}

	@Test
	void deveExporNoAdminSomenteMetadadosEditoriaisNecessarios() {
		AdminColaboradorResponse response = new AdminColaboradorResponse(UUID.randomUUID(), "colaborador",
				"Nome", "Função", null, null, UUID.randomUUID(), "/api/v1/public/imagens/1",
				"Alt", "top center", "https://arqueatec.com.br", true,
				EstadoEditorial.PUBLICADO, 1, 2);

		assertThat(response.publicacaoAutorizada()).isTrue();
		assertThat(response.estado()).isEqualTo(EstadoEditorial.PUBLICADO);
		assertThat(response.versao()).isEqualTo(2);
		assertThat(AdminColaboradorResponse.class.getDeclaredFields())
				.noneMatch(field -> field.getName().matches(".*(storage|criad|atualiz|exclu|autor).*"));
	}

	@Test
	void deveCriarEnvelopeTipadoImutavelAPartirDePage() {
		PublicColaboradorResponse item = new PublicColaboradorResponse(UUID.randomUUID(), "colaborador",
				"Nome", "Função", null, null, null, null, null, null, 0);
		ColaboradorPageResponse<PublicColaboradorResponse> page = ColaboradorPageResponse.from(
				new PageImpl<>(List.of(item)));

		assertThat(page.content()).containsExactly(item);
		assertThat(page.page()).isZero();
		assertThat(page.size()).isOne();
		assertThat(page.totalElements()).isOne();
		assertThat(page.first()).isTrue();
		assertThat(page.last()).isTrue();
		assertThatThrownBy(() -> page.content().add(item)).isInstanceOf(UnsupportedOperationException.class);
	}

	@Test
	void deveRejeitarMetadadosNegativos() {
		assertThatThrownBy(() -> new PublicColaboradorResponse(UUID.randomUUID(), "colaborador", "Nome",
				"Função", null, null, null, null, null, null, -1)).isInstanceOf(IllegalArgumentException.class);
		assertThatThrownBy(() -> new AdminColaboradorResponse(UUID.randomUUID(), "colaborador", "Nome",
				"Função", null, null, null, null, null, null, null, false, EstadoEditorial.RASCUNHO, 0, -1))
				.isInstanceOf(IllegalArgumentException.class);
		assertThatThrownBy(() -> new ColaboradorPageResponse<>(List.of(), -1, 20, 0, 0, true, true))
				.isInstanceOf(IllegalArgumentException.class);
	}
}
