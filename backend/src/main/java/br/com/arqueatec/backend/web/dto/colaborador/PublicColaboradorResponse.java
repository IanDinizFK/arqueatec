package br.com.arqueatec.backend.web.dto.colaborador;

import java.util.Objects;
import java.util.UUID;

/** Projeção pública de colaborador autorizado e publicado. */
public record PublicColaboradorResponse(
		UUID publicId,
		String slug,
		String nome,
		String funcao,
		String credenciais,
		String biografia,
		String imagemUrl,
		String imagemAlt,
		String posicaoImagem,
		String urlSocial,
		int ordem) {

	public PublicColaboradorResponse {
		Objects.requireNonNull(publicId, "publicId");
		Objects.requireNonNull(slug, "slug");
		Objects.requireNonNull(nome, "nome");
		Objects.requireNonNull(funcao, "funcao");
		if (ordem < 0) {
			throw new IllegalArgumentException("ordem não pode ser negativa");
		}
	}
}
