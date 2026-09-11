package br.com.arqueatec.backend.web.controller;

import br.com.arqueatec.backend.domain.auth.Usuario;
import br.com.arqueatec.backend.domain.imagem.Imagem;
import br.com.arqueatec.backend.repository.UsuarioRepository;
import br.com.arqueatec.backend.security.InvalidCredentialsException;
import br.com.arqueatec.backend.service.ImagemService;
import br.com.arqueatec.backend.web.dto.imagem.ImagemResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.util.Objects;
import java.util.UUID;

/** Endpoints administrativos de imagens; o ator é derivado exclusivamente do JWT. */
@RestController
@RequestMapping("/api/v1/admin/imagens")
@SecurityRequirement(name = "bearerAuth")
public class AdminImagemController {

	private final ImagemService imagemService;
	private final UsuarioRepository usuarioRepository;

	public AdminImagemController(ImagemService imagemService, UsuarioRepository usuarioRepository) {
		this.imagemService = Objects.requireNonNull(imagemService, "imagemService");
		this.usuarioRepository = Objects.requireNonNull(usuarioRepository, "usuarioRepository");
	}

	@PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE, produces = MediaType.APPLICATION_JSON_VALUE)
	@PreAuthorize("hasRole('ADMIN')")
	@Operation(summary = "Armazena uma imagem validada")
	@ApiResponses({
			@ApiResponse(responseCode = "201", description = "Imagem armazenada"),
			@ApiResponse(responseCode = "400", description = "Dimensões ou requisição inválida"),
			@ApiResponse(responseCode = "401", description = "Autenticação necessária"),
			@ApiResponse(responseCode = "403", description = "Acesso restrito a administradores"),
			@ApiResponse(responseCode = "413", description = "Arquivo excede o limite"),
			@ApiResponse(responseCode = "415", description = "Formato ou conteúdo não suportado")
	})
	public ResponseEntity<ImagemResponse> armazenar(@RequestPart("arquivo") MultipartFile arquivo,
			Authentication authentication) throws IOException {
		Long autorId = resolverAutorId(authentication);
		Imagem imagem;
		try (InputStream stream = Objects.requireNonNull(arquivo, "arquivo").getInputStream()) {
			imagem = imagemService.armazenar(stream, autorId);
		}
		return ResponseEntity.status(HttpStatus.CREATED).body(ImagemResponse.from(imagem));
	}

	@GetMapping(value = "/{publicId}", produces = MediaType.APPLICATION_JSON_VALUE)
	@PreAuthorize("hasRole('ADMIN')")
	@Operation(summary = "Consulta metadados administrativos de uma imagem")
	@ApiResponses({
			@ApiResponse(responseCode = "200", description = "Metadados encontrados"),
			@ApiResponse(responseCode = "401", description = "Autenticação necessária"),
			@ApiResponse(responseCode = "403", description = "Acesso restrito a administradores"),
			@ApiResponse(responseCode = "404", description = "Imagem não encontrada")
	})
	public ResponseEntity<ImagemResponse> buscar(@PathVariable UUID publicId) {
		return ResponseEntity.ok(ImagemResponse.from(imagemService.buscarAdministrativa(publicId)));
	}

	@DeleteMapping("/{publicId}")
	@PreAuthorize("hasRole('ADMIN')")
	@Operation(summary = "Exclui logicamente uma imagem")
	@ApiResponses({
			@ApiResponse(responseCode = "204", description = "Imagem excluída"),
			@ApiResponse(responseCode = "401", description = "Autenticação necessária"),
			@ApiResponse(responseCode = "403", description = "Acesso restrito a administradores"),
			@ApiResponse(responseCode = "404", description = "Imagem não encontrada"),
			@ApiResponse(responseCode = "409", description = "Imagem vinculada a conteúdo ativo")
	})
	public ResponseEntity<Void> remover(@PathVariable UUID publicId, Authentication authentication) {
		imagemService.remover(publicId, resolverAutorId(authentication));
		return ResponseEntity.status(HttpStatus.NO_CONTENT).build();
	}

	private Long resolverAutorId(Authentication authentication) {
		String subject = authentication == null ? null : authentication.getName();
		if (subject == null || subject.isBlank()) {
			throw new InvalidCredentialsException();
		}
		UUID publicId;
		try {
			publicId = UUID.fromString(subject);
		} catch (IllegalArgumentException exception) {
			throw new InvalidCredentialsException();
		}
		return usuarioRepository.findByPublicIdAndAtivoIsTrueAndExcluidoEmIsNull(publicId)
				.map(Usuario::getId)
				.filter(Objects::nonNull)
				.orElseThrow(InvalidCredentialsException::new);
	}
}
