package br.com.arqueatec.backend.web.dto.noticia;

import java.util.Objects;
import java.util.UUID;

/** Imagem de uma figura do corpo, com dimensões para reservar espaço na página (AC-026-008). */
public record ImagemConteudoResponse(UUID publicId, String url, int largura, int altura) {

	public ImagemConteudoResponse {
		Objects.requireNonNull(publicId, "publicId");
		Objects.requireNonNull(url, "url");
	}
}
