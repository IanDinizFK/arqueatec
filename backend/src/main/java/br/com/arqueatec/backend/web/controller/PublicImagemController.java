package br.com.arqueatec.backend.web.controller;

import br.com.arqueatec.backend.domain.imagem.Imagem;
import br.com.arqueatec.backend.service.ImagemService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import org.springframework.core.io.InputStreamResource;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.io.IOException;
import java.time.Duration;
import java.util.UUID;

/** Entrega bytes somente de imagens ativas, sem revelar o filesystem ao cliente. */
@RestController
@RequestMapping("/api/v1/public/imagens")
public class PublicImagemController {

	private final ImagemService imagemService;

	public PublicImagemController(ImagemService imagemService) {
		this.imagemService = imagemService;
	}

	private static String extensao(String contentType) {
		return switch (contentType) {
			case "image/jpeg" -> ".jpg";
			case "image/png" -> ".png";
			case "image/webp" -> ".webp";
			default -> "";
		};
	}

	@GetMapping("/{publicId}")
	@Operation(summary = "Entrega uma imagem ativa")
	@ApiResponses({
			@ApiResponse(responseCode = "200", description = "Bytes da imagem"),
			@ApiResponse(responseCode = "404", description = "Imagem não encontrada ou inativa")
	})
	public ResponseEntity<InputStreamResource> buscar(@PathVariable UUID publicId) throws IOException {
		ImagemService.ImagemConteudo conteudo = imagemService.abrirConteudoPublico(publicId);
		Imagem imagem = conteudo.imagem();
		String etag = "\"" + imagem.getSha256() + "\"";
		return ResponseEntity.ok()
				.contentType(MediaType.parseMediaType(imagem.getContentType()))
				.contentLength(imagem.getTamanhoBytes())
				.eTag(etag)
				.cacheControl(CacheControl.maxAge(Duration.ofDays(365)).cachePublic().immutable())
				.header("X-Content-Type-Options", "nosniff")
				// Mesmo aberta diretamente, a resposta nunca executa script nem carrega recursos.
				.header("Content-Security-Policy", "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; sandbox")
				.header("Cross-Origin-Resource-Policy", "same-site")
				.header("Content-Disposition", "inline; filename=\"" + publicId + extensao(imagem.getContentType()) + "\"")
				/* O ResourceHttpMessageConverter fecha o InputStreamResource após escrever a resposta. */
				.body(new InputStreamResource(conteudo.stream()));
	}
}
