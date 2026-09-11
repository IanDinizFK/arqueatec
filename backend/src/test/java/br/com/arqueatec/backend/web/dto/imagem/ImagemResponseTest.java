package br.com.arqueatec.backend.web.dto.imagem;

import br.com.arqueatec.backend.domain.imagem.Imagem;
import org.junit.jupiter.api.Test;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

class ImagemResponseTest {

	@Test
	void deveMontarUrlPublicaESomenteMetadadosPermitidos() {
		UUID publicId = UUID.randomUUID();
		Imagem imagem = Imagem.criar(publicId,
				publicId + ".jpg", "image/jpeg", 10, 2, 5, "a".repeat(64), 42L);

		ImagemResponse response = ImagemResponse.from(imagem);

		assertThat(response.publicId()).isEqualTo(publicId);
		assertThat(response.url()).isEqualTo("/api/v1/public/imagens/" + publicId);
		assertThat(response.contentType()).isEqualTo("image/jpeg");
		assertThat(response.sizeBytes()).isEqualTo(10);
		assertThat(response.width()).isEqualTo(2);
		assertThat(response.height()).isEqualTo(5);
		assertThat(response.sha256()).hasSize(64);
		assertThat(response.version()).isZero();
	}
}
