package br.com.arqueatec.backend.web.dto.noticia;

import br.com.arqueatec.backend.domain.imagem.Imagem;
import br.com.arqueatec.backend.domain.noticia.EstadoEditorial;
import br.com.arqueatec.backend.domain.noticia.Noticia;
import org.junit.jupiter.api.Test;
import org.springframework.data.domain.PageImpl;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class NoticiaMapperTest {

	private final NoticiaMapper mapper = new NoticiaMapper();

	@Test
	void deveMapearRespostaPublicaSemCamposInternosEComUrlDaImagem() {
		UUID imagemPublicId = UUID.randomUUID();
		Noticia noticia = noticiaPublicada(imagemPublicId);

		PublicNoticiaResponse response = mapper.toPublicResponse(noticia);

		assertThat(response.publicId()).isEqualTo(noticia.getPublicId());
		assertThat(response.slug()).isEqualTo("noticia-aprovada");
		assertThat(response.imagemUrl()).isEqualTo("/api/v1/public/imagens/" + imagemPublicId);
		assertThat(PublicNoticiaResponse.class.getDeclaredFields())
				.noneMatch(field -> field.getName().matches(".*(estado|versao|storage|criad|atualiz|exclu|autor).*"));
	}

	@Test
	void deveMapearRespostaAdministrativaSemStorageAutoriaOuExclusao() {
		Noticia noticia = noticiaPublicada(UUID.randomUUID());

		AdminNoticiaResponse response = mapper.toAdminResponse(noticia);

		assertThat(response.estado()).isEqualTo(EstadoEditorial.PUBLICADO);
		assertThat(response.versao()).isZero();
		assertThat(response.imagemPublicId()).isEqualTo(noticia.getImagem().getPublicId());
		assertThat(AdminNoticiaResponse.class.getDeclaredFields())
				.noneMatch(field -> field.getName().matches(".*(storage|criad|atualiz|exclu|autor).*"));
	}

	@Test
	void deveConverterPaginaPreservandoTipoEQuantidade() {
		Noticia noticia = noticiaPublicada(null);

		NoticiaPageResponse<PublicNoticiaResponse> page = mapper.toPublicPage(
				new PageImpl<>(List.of(noticia)));

		assertThat(page.content()).hasSize(1);
		assertThat(page.content().get(0).slug()).isEqualTo("noticia-aprovada");
		assertThat(page.totalElements()).isOne();
	}

	@Test
	void deveFalharComAgregadoAusenteParaEvitarRespostaInconsistente() {
		assertThatThrownBy(() -> mapper.toPublicResponse(null)).isInstanceOf(NullPointerException.class);
		assertThatThrownBy(() -> mapper.toAdminPage(null)).isInstanceOf(NullPointerException.class);
	}

	private static Noticia noticiaPublicada(UUID imagemPublicId) {
		Imagem imagem = imagemPublicId == null ? null : Imagem.criar(imagemPublicId,
				imagemPublicId + ".png", "image/png", 1, 1, 1, "a".repeat(64), null);
		return Noticia.criar(UUID.randomUUID(), "noticia-aprovada", "inovacao", "Título aprovado",
				"Resumo aprovado", "Conteúdo aprovado", Instant.parse("2026-09-07T12:00:00Z"),
				imagem, imagem == null ? null : "Imagem aprovada", "/noticias/noticia-aprovada",
				EstadoEditorial.PUBLICADO, 3, null);
	}
}
