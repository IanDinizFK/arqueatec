package br.com.arqueatec.backend.web.dto.colaborador;

import br.com.arqueatec.backend.domain.colaborador.Colaborador;
import br.com.arqueatec.backend.domain.imagem.Imagem;
import br.com.arqueatec.backend.web.dto.imagem.ImagemResponse;
import org.springframework.data.domain.Page;
import org.springframework.stereotype.Component;

import java.util.Objects;
import java.util.UUID;

/** Converte o agregado de colaborador em projeções HTTP sem expor campos internos. */
@Component
public class ColaboradorMapper {

	/** Mapeia um colaborador já filtrado pelo service para o contrato público. */
	public PublicColaboradorResponse toPublicResponse(Colaborador colaborador) {
		Colaborador safeColaborador = Objects.requireNonNull(colaborador, "colaborador");
		return new PublicColaboradorResponse(
				safeColaborador.getPublicId(),
				safeColaborador.getSlug(),
				safeColaborador.getNome(),
				safeColaborador.getFuncao(),
				safeColaborador.getCredenciais(),
				safeColaborador.getBiografia(),
				imagemUrl(safeColaborador),
				safeColaborador.getImagemAlt(),
				safeColaborador.getPosicaoImagem(),
				safeColaborador.getUrlSocial(),
				safeColaborador.getOrdem());
	}

	/** Mapeia um colaborador para o backoffice sem autoria, exclusão ou storage key. */
	public AdminColaboradorResponse toAdminResponse(Colaborador colaborador) {
		Colaborador safeColaborador = Objects.requireNonNull(colaborador, "colaborador");
		Imagem imagem = safeColaborador.getImagem();
		UUID imagemPublicId = imagem == null ? null : imagem.getPublicId();
		return new AdminColaboradorResponse(
				safeColaborador.getPublicId(),
				safeColaborador.getSlug(),
				safeColaborador.getNome(),
				safeColaborador.getFuncao(),
				safeColaborador.getCredenciais(),
				safeColaborador.getBiografia(),
				imagemPublicId,
				imagemPublicId == null ? null : ImagemResponse.publicUrl(imagemPublicId),
				safeColaborador.getImagemAlt(),
				safeColaborador.getPosicaoImagem(),
				safeColaborador.getUrlSocial(),
				safeColaborador.isPublicacaoAutorizada(),
				safeColaborador.getEstado(),
				safeColaborador.getOrdem(),
				safeColaborador.getVersao());
	}

	/** Converte cada item da página pública, preservando apenas metadados tipados. */
	public ColaboradorPageResponse<PublicColaboradorResponse> toPublicPage(Page<Colaborador> page) {
		Page<PublicColaboradorResponse> mapped = Objects.requireNonNull(page, "page")
				.map(this::toPublicResponse);
		return ColaboradorPageResponse.from(mapped);
	}

	/** Converte uma página administrativa para a projeção de backoffice. */
	public ColaboradorPageResponse<AdminColaboradorResponse> toAdminPage(Page<Colaborador> page) {
		Page<AdminColaboradorResponse> mapped = Objects.requireNonNull(page, "page")
				.map(this::toAdminResponse);
		return ColaboradorPageResponse.from(mapped);
	}

	private static String imagemUrl(Colaborador colaborador) {
		Imagem imagem = colaborador.getImagem();
		return imagem == null ? null : ImagemResponse.publicUrl(imagem.getPublicId());
	}
}
