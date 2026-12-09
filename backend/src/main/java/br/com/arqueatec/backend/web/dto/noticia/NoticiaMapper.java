package br.com.arqueatec.backend.web.dto.noticia;

import br.com.arqueatec.backend.domain.imagem.Imagem;
import br.com.arqueatec.backend.domain.noticia.Noticia;
import br.com.arqueatec.backend.web.dto.imagem.ImagemResponse;
import org.springframework.data.domain.Page;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Objects;
import java.util.UUID;

/** Converte o agregado editorial em projeções HTTP sem expor campos internos. */
@Component
public class NoticiaMapper {

	/** Mapeia uma notícia já filtrada pelo service para o contrato público. */
	public PublicNoticiaResponse toPublicResponse(Noticia noticia) {
		Noticia safeNoticia = Objects.requireNonNull(noticia, "noticia");
		return new PublicNoticiaResponse(
				safeNoticia.getPublicId(),
				safeNoticia.getSlug(),
				safeNoticia.getTag(),
				safeNoticia.getTitulo(),
				safeNoticia.getResumo(),
				safeNoticia.getConteudo(),
				safeNoticia.getPublicacao(),
				imagemUrl(safeNoticia),
				safeNoticia.getImagemAlt(),
				safeNoticia.getDestino(),
				safeNoticia.getFormatoConteudo(),
				imagensConteudo(safeNoticia),
				safeNoticia.getContextoPublicacao());
	}

	/** Mapeia uma notícia para o backoffice sem storage key, autoria ou exclusão. */
	public AdminNoticiaResponse toAdminResponse(Noticia noticia) {
		Noticia safeNoticia = Objects.requireNonNull(noticia, "noticia");
		Imagem imagem = safeNoticia.getImagem();
		UUID imagemPublicId = imagem == null ? null : imagem.getPublicId();
		return new AdminNoticiaResponse(
				safeNoticia.getPublicId(),
				safeNoticia.getSlug(),
				safeNoticia.getTag(),
				safeNoticia.getTitulo(),
				safeNoticia.getResumo(),
				safeNoticia.getConteudo(),
				safeNoticia.getPublicacao(),
				imagemPublicId,
				imagemPublicId == null ? null : ImagemResponse.publicUrl(imagemPublicId),
				safeNoticia.getImagemAlt(),
				safeNoticia.getDestino(),
				safeNoticia.getEstado(),
				safeNoticia.getOrdem(),
				safeNoticia.getVersao(),
				safeNoticia.getFormatoConteudo(),
				imagensConteudo(safeNoticia),
				safeNoticia.getContextoPublicacao());
	}

	/** Converte cada item da página, preservando somente metadados de paginação tipados. */
	public NoticiaPageResponse<PublicNoticiaResponse> toPublicPage(Page<Noticia> page) {
		Page<PublicNoticiaResponse> mapped = Objects.requireNonNull(page, "page").map(this::toPublicResponse);
		return NoticiaPageResponse.from(mapped);
	}

	/** Converte uma página administrativa para a projeção de backoffice. */
	public NoticiaPageResponse<AdminNoticiaResponse> toAdminPage(Page<Noticia> page) {
		Page<AdminNoticiaResponse> mapped = Objects.requireNonNull(page, "page").map(this::toAdminResponse);
		return NoticiaPageResponse.from(mapped);
	}

	/** Imagens distintas das figuras do corpo, na ordem de aparição. */
	private static List<ImagemConteudoResponse> imagensConteudo(Noticia noticia) {
		return noticia.getImagensConteudo().stream()
				.map(vinculo -> vinculo.getImagem())
				.distinct()
				.map(imagem -> new ImagemConteudoResponse(imagem.getPublicId(),
						ImagemResponse.publicUrl(imagem.getPublicId()), imagem.getLargura(), imagem.getAltura()))
				.toList();
	}

	private static String imagemUrl(Noticia noticia) {
		Imagem imagem = noticia.getImagem();
		return imagem == null ? null : ImagemResponse.publicUrl(imagem.getPublicId());
	}
}
