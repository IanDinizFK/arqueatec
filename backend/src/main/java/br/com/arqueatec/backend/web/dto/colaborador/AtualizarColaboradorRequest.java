package br.com.arqueatec.backend.web.dto.colaborador;

import br.com.arqueatec.backend.domain.noticia.EstadoEditorial;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

import java.util.UUID;

/** Contrato administrativo de alteração completa com versão esperada para lock otimista. */
public record AtualizarColaboradorRequest(
		@NotBlank @Size(max = 180) @Pattern(regexp = ColaboradorRequestValidation.SLUG_PATTERN) String slug,
		@NotBlank @Size(max = 200) String nome,
		@NotBlank @Size(max = 150) String funcao,
		@Size(max = 300) String credenciais,
		String biografia,
		UUID imagemPublicId,
		@Size(max = 300) String imagemAlt,
		@Size(max = 80) @Pattern(regexp = ColaboradorRequestValidation.IMAGE_POSITION_PATTERN) String posicaoImagem,
		@Size(max = 500) @Pattern(regexp = ColaboradorRequestValidation.SOCIAL_URL_PATTERN) String urlSocial,
		Boolean publicacaoAutorizada,
		@PositiveOrZero Integer ordem,
		EstadoEditorial estado,
		@NotNull @PositiveOrZero Long versao) {

	public AtualizarColaboradorRequest {
		slug = ColaboradorRequestValidation.textoOuNulo(slug);
		nome = ColaboradorRequestValidation.textoOuNulo(nome);
		funcao = ColaboradorRequestValidation.textoOuNulo(funcao);
		credenciais = ColaboradorRequestValidation.textoOuNulo(credenciais);
		biografia = ColaboradorRequestValidation.textoOuNulo(biografia);
		imagemAlt = ColaboradorRequestValidation.textoOuNulo(imagemAlt);
		posicaoImagem = ColaboradorRequestValidation.textoOuNulo(posicaoImagem);
		urlSocial = ColaboradorRequestValidation.textoOuNulo(urlSocial);
		publicacaoAutorizada = publicacaoAutorizada != null && publicacaoAutorizada;
		ordem = ordem == null ? 0 : ordem;
	}

	/** Atalho para alteração completa preservando o estado atual no service. */
	public AtualizarColaboradorRequest(String slug, String nome, String funcao, String credenciais,
			String biografia, UUID imagemPublicId, String imagemAlt, String posicaoImagem, String urlSocial,
			boolean publicacaoAutorizada, Integer ordem, Long versao) {
		this(slug, nome, funcao, credenciais, biografia, imagemPublicId, imagemAlt, posicaoImagem, urlSocial,
				publicacaoAutorizada, ordem, null, versao);
	}

	@AssertTrue(message = "A imagem deve possuir texto alternativo e não pode possuir alt sem imagem.")
	public boolean isImagemAltValido() {
		return ColaboradorRequestValidation.imagemAltPermitido(imagemPublicId, imagemAlt);
	}

	@AssertTrue(message = "A URL social deve ser HTTPS e não pode possuir credenciais.")
	public boolean isUrlSocialValido() {
		return ColaboradorRequestValidation.urlSocialPermitida(urlSocial);
	}

	@AssertTrue(message = "Os campos textuais do perfil não podem conter caracteres de controle.")
	public boolean isPerfilValido() {
		return ColaboradorRequestValidation.textoSemControle(slug, nome, funcao, credenciais, biografia,
				imagemAlt, posicaoImagem, urlSocial);
	}

	@AssertTrue(message = "Publicação exige nome, função, imagem, texto alternativo e autorização positiva.")
	public boolean isPublicacaoValida() {
		return estado != EstadoEditorial.PUBLICADO
				|| ColaboradorRequestValidation.publicacaoPermitida(publicacaoAutorizada, imagemPublicId,
						imagemAlt, nome, funcao);
	}
}
