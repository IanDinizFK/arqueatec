package br.com.arqueatec.backend.web.dto.noticia;

import br.com.arqueatec.backend.domain.noticia.EstadoEditorial;

import java.time.Instant;
import java.util.Objects;
import java.util.UUID;

/** Projeção administrativa sem chave de storage, autoria interna ou marca de exclusão. */
public record AdminNoticiaResponse(
		UUID publicId,
		String slug,
		String tag,
		String titulo,
		String resumo,
		String conteudo,
		Instant dataPublicacao,
		UUID imagemPublicId,
		String imagemUrl,
		String imagemAlt,
		String destino,
		EstadoEditorial estado,
		int ordem,
		long versao) {

	public AdminNoticiaResponse {
		Objects.requireNonNull(publicId, "publicId");
		Objects.requireNonNull(slug, "slug");
		Objects.requireNonNull(tag, "tag");
		Objects.requireNonNull(titulo, "titulo");
		Objects.requireNonNull(resumo, "resumo");
		Objects.requireNonNull(conteudo, "conteudo");
		Objects.requireNonNull(estado, "estado");
		if (ordem < 0) {
			throw new IllegalArgumentException("ordem não pode ser negativa");
		}
		if (versao < 0) {
			throw new IllegalArgumentException("versao não pode ser negativa");
		}
	}
}
