package br.com.arqueatec.backend.web.dto.noticia;

import br.com.arqueatec.backend.domain.noticia.EstadoEditorial;
import org.junit.jupiter.api.Test;
import org.springframework.data.domain.PageImpl;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

class NoticiaResponseTest {

	@Test
	void deveManterProjecaoPublicaSemCamposAdministrativos() {
		UUID publicId = UUID.randomUUID();
		PublicNoticiaResponse response = new PublicNoticiaResponse(publicId, "noticia", "tag", "Título",
				"Resumo", "Conteúdo", Instant.parse("2026-09-08T12:00:00Z"),
				"/api/v1/public/imagens/" + publicId, "Alt contextual", "/noticia");

		assertThat(response.publicId()).isEqualTo(publicId);
		assertThat(response.imagemUrl()).startsWith("/api/v1/public/imagens/");
		assertThat(PublicNoticiaResponse.class.getDeclaredFields())
				.noneMatch(field -> field.getName().matches(".*(estado|versao|storage|autoria|exclu).*"));
	}

	@Test
	void deveExporSomenteEstadoEVersaoEditorialNoAdmin() {
		AdminNoticiaResponse response = new AdminNoticiaResponse(UUID.randomUUID(), "noticia", "tag", "Título",
				"Resumo", "Conteúdo", Instant.now(), UUID.randomUUID(),
				"/api/v1/public/imagens/1", "Alt", "/noticia", EstadoEditorial.PUBLICADO, 1, 2);

		assertThat(response.estado()).isEqualTo(EstadoEditorial.PUBLICADO);
		assertThat(response.versao()).isEqualTo(2);
		assertThat(AdminNoticiaResponse.class.getDeclaredFields())
				.noneMatch(field -> field.getName().matches(".*(storage|criadoPor|atualizadoPor|exclu).*"));
	}

	@Test
	void deveCriarEnvelopeTipadoEImutavelAPartirDePage() {
		PublicNoticiaResponse item = new PublicNoticiaResponse(UUID.randomUUID(), "noticia", "tag", "Título",
				"Resumo", "Conteúdo", Instant.now(), null, null, null);
		NoticiaPageResponse<PublicNoticiaResponse> page = NoticiaPageResponse.from(new PageImpl<>(List.of(item)));

		assertThat(page.content()).containsExactly(item);
		assertThat(page.page()).isZero();
		assertThat(page.size()).isEqualTo(1);
		assertThat(page.totalElements()).isEqualTo(1);
		assertThat(page.first()).isTrue();
		assertThat(page.last()).isTrue();
	}
}
