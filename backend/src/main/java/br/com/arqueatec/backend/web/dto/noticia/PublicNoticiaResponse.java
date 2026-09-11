package br.com.arqueatec.backend.web.dto.noticia;

import java.time.Instant;
import java.util.Objects;
import java.util.UUID;

/** Projeção pública de notícia publicada, sem estado editorial ou dados administrativos. */
public record PublicNoticiaResponse(
		UUID publicId,
		String slug,
		String tag,
		String titulo,
		String resumo,
		String conteudo,
		Instant dataPublicacao,
		String imagemUrl,
		String imagemAlt,
		String destino) {

	public PublicNoticiaResponse {
		Objects.requireNonNull(publicId, "publicId");
		Objects.requireNonNull(slug, "slug");
		Objects.requireNonNull(tag, "tag");
		Objects.requireNonNull(titulo, "titulo");
		Objects.requireNonNull(resumo, "resumo");
		Objects.requireNonNull(conteudo, "conteudo");
		Objects.requireNonNull(dataPublicacao, "dataPublicacao");
	}
}
