package br.com.arqueatec.backend.web.dto.noticia;

import br.com.arqueatec.backend.domain.noticia.EstadoEditorial;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.UUID;

/** Contrato administrativo de alteração completa com versão esperada para lock otimista. */
public record AtualizarNoticiaRequest(
		@NotBlank @Size(max = 180) @Pattern(regexp = NoticiaRequestValidation.SLUG_PATTERN) String slug,
		@NotBlank @Size(max = 80) String tag,
		@NotBlank @Size(max = 200) String titulo,
		@NotBlank @Size(max = 600) String resumo,
		@NotBlank String conteudo,
		Instant dataPublicacao,
		UUID imagemPublicId,
		@Size(max = 300) String imagemAlt,
		@Size(max = 500) @Pattern(regexp = NoticiaRequestValidation.DESTINO_PATTERN) String destino,
		@PositiveOrZero Integer ordem,
		EstadoEditorial estado,
		@NotNull @PositiveOrZero Long versao) {

	public AtualizarNoticiaRequest {
		slug = NoticiaRequestValidation.textoOuNulo(slug);
		tag = NoticiaRequestValidation.textoOuNulo(tag);
		titulo = NoticiaRequestValidation.textoOuNulo(titulo);
		resumo = NoticiaRequestValidation.textoOuNulo(resumo);
		conteudo = NoticiaRequestValidation.textoOuNulo(conteudo);
		imagemAlt = NoticiaRequestValidation.textoOuNulo(imagemAlt);
		destino = NoticiaRequestValidation.textoOuNulo(destino);
		ordem = ordem == null ? 0 : ordem;
		estado = estado == null ? EstadoEditorial.RASCUNHO : estado;
	}

	/** Atalho para alteração sem modificar o estado editorial. */
	public AtualizarNoticiaRequest(String slug, String tag, String titulo, String resumo,
			String conteudo, Instant dataPublicacao, UUID imagemPublicId, String imagemAlt,
			String destino, Integer ordem, Long versao) {
		this(slug, tag, titulo, resumo, conteudo, dataPublicacao, imagemPublicId, imagemAlt,
				destino, ordem, null, versao);
	}

	@AssertTrue(message = "A imagem deve possuir texto alternativo e não pode possuir alt sem imagem.")
	public boolean isImagemAltValido() {
		return NoticiaRequestValidation.imagemAltPermitido(imagemPublicId, imagemAlt);
	}

	@AssertTrue(message = "O destino deve ser um caminho interno ou uma URL HTTPS.")
	public boolean isDestinoValido() {
		return NoticiaRequestValidation.destinoPermitido(destino);
	}
}
