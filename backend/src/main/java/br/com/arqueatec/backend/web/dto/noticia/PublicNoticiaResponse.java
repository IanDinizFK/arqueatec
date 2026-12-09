package br.com.arqueatec.backend.web.dto.noticia;

import br.com.arqueatec.backend.domain.noticia.FormatoConteudo;

import java.time.Instant;
import java.util.List;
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
		String destino,
		FormatoConteudo formatoConteudo,
		List<ImagemConteudoResponse> imagensConteudo,
		String contextoPublicacao) {

	public PublicNoticiaResponse(UUID publicId, String slug, String tag, String titulo, String resumo, String conteudo,
            Instant dataPublicacao, String imagemUrl, String imagemAlt, String destino, FormatoConteudo formatoConteudo, List<ImagemConteudoResponse> imagensConteudo) {
        this(publicId, slug, tag, titulo, resumo, conteudo, dataPublicacao, imagemUrl, imagemAlt, destino, formatoConteudo, imagensConteudo, null);
    }

	/** Compatível com a projeção anterior à spec 026 (texto puro, sem figuras). */
	public PublicNoticiaResponse(UUID publicId, String slug, String tag, String titulo, String resumo,
			String conteudo, Instant dataPublicacao, String imagemUrl, String imagemAlt, String destino) {
		this(publicId, slug, tag, titulo, resumo, conteudo, dataPublicacao, imagemUrl, imagemAlt, destino,
				FormatoConteudo.TEXTO, List.of());
	}

	public PublicNoticiaResponse {
		formatoConteudo = formatoConteudo == null ? FormatoConteudo.TEXTO : formatoConteudo;
		imagensConteudo = imagensConteudo == null ? List.of() : List.copyOf(imagensConteudo);
		Objects.requireNonNull(publicId, "publicId");
		Objects.requireNonNull(slug, "slug");
		Objects.requireNonNull(tag, "tag");
		Objects.requireNonNull(titulo, "titulo");
		Objects.requireNonNull(resumo, "resumo");
		Objects.requireNonNull(conteudo, "conteudo");
		Objects.requireNonNull(dataPublicacao, "dataPublicacao");
	}
}
