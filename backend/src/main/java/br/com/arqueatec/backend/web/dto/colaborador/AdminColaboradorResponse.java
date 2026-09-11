package br.com.arqueatec.backend.web.dto.colaborador;

import br.com.arqueatec.backend.domain.noticia.EstadoEditorial;

import java.util.Objects;
import java.util.UUID;

/** Projeção administrativa sem autoria, exclusão lógica ou chave de storage. */
public record AdminColaboradorResponse(
		UUID publicId,
		String slug,
		String nome,
		String funcao,
		String credenciais,
		String biografia,
		UUID imagemPublicId,
		String imagemUrl,
		String imagemAlt,
		String posicaoImagem,
		String urlSocial,
		boolean publicacaoAutorizada,
		EstadoEditorial estado,
		int ordem,
		long versao) {

	public AdminColaboradorResponse {
		Objects.requireNonNull(publicId, "publicId");
		Objects.requireNonNull(slug, "slug");
		Objects.requireNonNull(nome, "nome");
		Objects.requireNonNull(funcao, "funcao");
		Objects.requireNonNull(estado, "estado");
		if (ordem < 0) {
			throw new IllegalArgumentException("ordem não pode ser negativa");
		}
		if (versao < 0) {
			throw new IllegalArgumentException("versao não pode ser negativa");
		}
	}
}
