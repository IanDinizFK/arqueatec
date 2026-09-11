package br.com.arqueatec.backend.web.dto.imagem;

import br.com.arqueatec.backend.domain.imagem.Imagem;

import java.util.Objects;
import java.util.UUID;

/** Metadados de imagem expostos pela API, sem chave física ou caminho interno. */
public record ImagemResponse(
		UUID publicId,
		String url,
		String contentType,
		long sizeBytes,
		int width,
		int height,
		String sha256,
		Long version) {

	private static final String PUBLIC_URL_PREFIX = "/api/v1/public/imagens/";

	public ImagemResponse {
		Objects.requireNonNull(publicId, "publicId");
		Objects.requireNonNull(url, "url");
		Objects.requireNonNull(contentType, "contentType");
		Objects.requireNonNull(sha256, "sha256");
		Objects.requireNonNull(version, "version");
	}

	public static ImagemResponse from(Imagem imagem) {
		Imagem safeImagem = Objects.requireNonNull(imagem, "imagem");
		UUID publicId = Objects.requireNonNull(safeImagem.getPublicId(), "publicId");
		return new ImagemResponse(publicId, publicUrl(publicId), safeImagem.getContentType(),
				safeImagem.getTamanhoBytes(), safeImagem.getLargura(), safeImagem.getAltura(),
				safeImagem.getSha256(), safeImagem.getVersao());
	}

	public static String publicUrl(UUID publicId) {
		return PUBLIC_URL_PREFIX + Objects.requireNonNull(publicId, "publicId");
	}
}
