package br.com.arqueatec.backend.web.controller;

import br.com.arqueatec.backend.domain.auth.Usuario;
import br.com.arqueatec.backend.domain.noticia.EstadoEditorial;
import br.com.arqueatec.backend.domain.noticia.Noticia;
import br.com.arqueatec.backend.repository.UsuarioRepository;
import br.com.arqueatec.backend.security.InvalidCredentialsException;
import br.com.arqueatec.backend.service.NoticiaPagePolicy;
import br.com.arqueatec.backend.service.NoticiaService;
import br.com.arqueatec.backend.web.dto.noticia.AdminNoticiaResponse;
import br.com.arqueatec.backend.web.dto.noticia.AtualizarEstadoNoticiaRequest;
import br.com.arqueatec.backend.web.dto.noticia.AtualizarNoticiaRequest;
import br.com.arqueatec.backend.web.dto.noticia.CriarNoticiaRequest;
import br.com.arqueatec.backend.web.dto.noticia.NoticiaMapper;
import br.com.arqueatec.backend.web.dto.noticia.NoticiaPageResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.Objects;
import java.util.UUID;

/** Operações editoriais administrativas protegidas por role e ator do JWT. */
@RestController
@RequestMapping(value = "/api/v1/admin/noticias", produces = MediaType.APPLICATION_JSON_VALUE)
@SecurityRequirement(name = "bearerAuth")
@Tag(name = "Notícias administrativas", description = "Gestão do conteúdo editorial")
public class AdminNoticiaController {

	private final NoticiaService noticiaService;
	private final NoticiaMapper noticiaMapper;
	private final NoticiaPagePolicy pagePolicy;
	private final UsuarioRepository usuarioRepository;

	public AdminNoticiaController(NoticiaService noticiaService, NoticiaMapper noticiaMapper,
			NoticiaPagePolicy pagePolicy, UsuarioRepository usuarioRepository) {
		this.noticiaService = Objects.requireNonNull(noticiaService, "noticiaService");
		this.noticiaMapper = Objects.requireNonNull(noticiaMapper, "noticiaMapper");
		this.pagePolicy = Objects.requireNonNull(pagePolicy, "pagePolicy");
		this.usuarioRepository = Objects.requireNonNull(usuarioRepository, "usuarioRepository");
	}

	@GetMapping
	@PreAuthorize("hasRole('ADMIN')")
	@Operation(summary = "Lista notícias no backoffice")
	@ApiResponses({
			@ApiResponse(responseCode = "200", description = "Página administrativa"),
			@ApiResponse(responseCode = "400", description = "Parâmetros inválidos"),
			@ApiResponse(responseCode = "401", description = "Bearer ausente ou inválido"),
			@ApiResponse(responseCode = "403", description = "Acesso restrito a administradores")
	})
	public ResponseEntity<NoticiaPageResponse<AdminNoticiaResponse>> listar(
			@RequestParam(required = false) EstadoEditorial estado,
			@RequestParam(name = "q", required = false) String consulta,
			@RequestParam(required = false) String tag,
			@RequestParam(required = false) Integer page,
			@RequestParam(required = false) Integer size,
			@RequestParam(required = false) String sort) {
		Pageable pageable = pagePolicy.pageable(page, size, sort);
		return ResponseEntity.ok(noticiaMapper.toAdminPage(
				noticiaService.listarAdministrativas(estado, consulta, tag, pageable)));
	}

	@GetMapping("/{publicId}")
	@PreAuthorize("hasRole('ADMIN')")
	@Operation(summary = "Consulta uma notícia no backoffice")
	@ApiResponses({
			@ApiResponse(responseCode = "200", description = "Notícia encontrada"),
			@ApiResponse(responseCode = "401", description = "Bearer ausente ou inválido"),
			@ApiResponse(responseCode = "403", description = "Acesso restrito a administradores"),
			@ApiResponse(responseCode = "404", description = "Notícia não encontrada")
	})
	public ResponseEntity<AdminNoticiaResponse> buscar(@PathVariable UUID publicId) {
		return ResponseEntity.ok(noticiaMapper.toAdminResponse(noticiaService.buscarAdministrativa(publicId)));
	}

	@PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE)
	@PreAuthorize("hasRole('ADMIN')")
	@Operation(summary = "Cria uma notícia editorial")
	@ApiResponses({
			@ApiResponse(responseCode = "201", description = "Notícia criada"),
			@ApiResponse(responseCode = "400", description = "Dados editoriais inválidos"),
			@ApiResponse(responseCode = "401", description = "Bearer ausente ou inválido"),
			@ApiResponse(responseCode = "403", description = "Acesso restrito a administradores"),
			@ApiResponse(responseCode = "409", description = "Slug ou imagem em conflito")
	})
	public ResponseEntity<AdminNoticiaResponse> criar(@Valid @RequestBody CriarNoticiaRequest request,
			Authentication authentication) {
		Noticia noticia = noticiaService.criar(request.slug(), request.tag(), request.titulo(), request.resumo(),
				request.conteudo(), request.formatoConteudo(), request.dataPublicacao(), request.imagemPublicId(),
				request.imagemAlt(),
				request.destino(), request.ordem(), request.estado(), resolverAutorId(authentication), request.contextoPublicacao());
		return ResponseEntity.status(HttpStatus.CREATED).body(noticiaMapper.toAdminResponse(noticia));
	}

	@PutMapping(value = "/{publicId}", consumes = MediaType.APPLICATION_JSON_VALUE)
	@PreAuthorize("hasRole('ADMIN')")
	@Operation(summary = "Atualiza uma notícia com lock otimista")
	@ApiResponses({
			@ApiResponse(responseCode = "200", description = "Notícia atualizada"),
			@ApiResponse(responseCode = "400", description = "Dados editoriais inválidos"),
			@ApiResponse(responseCode = "401", description = "Bearer ausente ou inválido"),
			@ApiResponse(responseCode = "403", description = "Acesso restrito a administradores"),
			@ApiResponse(responseCode = "404", description = "Notícia não encontrada"),
			@ApiResponse(responseCode = "409", description = "Slug, imagem ou versão em conflito")
	})
	public ResponseEntity<AdminNoticiaResponse> atualizar(@PathVariable UUID publicId,
			@Valid @RequestBody AtualizarNoticiaRequest request, Authentication authentication) {
		Noticia noticia = noticiaService.atualizar(publicId, request.versao(), request.slug(), request.tag(),
				request.titulo(), request.resumo(), request.conteudo(), request.formatoConteudo(),
				request.dataPublicacao(),
				request.imagemPublicId(), request.imagemAlt(), request.destino(), request.ordem(), request.estado(),
				resolverAutorId(authentication), request.contextoPublicacao());
		return ResponseEntity.ok(noticiaMapper.toAdminResponse(noticia));
	}

	@PatchMapping(value = "/{publicId}/estado", consumes = MediaType.APPLICATION_JSON_VALUE)
	@PreAuthorize("hasRole('ADMIN')")
	@Operation(summary = "Altera o estado editorial")
	@ApiResponses({
			@ApiResponse(responseCode = "200", description = "Estado alterado"),
			@ApiResponse(responseCode = "400", description = "Estado ou versão inválidos"),
			@ApiResponse(responseCode = "401", description = "Bearer ausente ou inválido"),
			@ApiResponse(responseCode = "403", description = "Acesso restrito a administradores"),
			@ApiResponse(responseCode = "404", description = "Notícia não encontrada"),
			@ApiResponse(responseCode = "409", description = "Versão ou transição em conflito")
	})
	public ResponseEntity<AdminNoticiaResponse> alterarEstado(@PathVariable UUID publicId,
			@Valid @RequestBody AtualizarEstadoNoticiaRequest request, Authentication authentication) {
		Noticia noticia = noticiaService.alterarEstado(publicId, request.estado(), request.versao(),
				resolverAutorId(authentication));
		return ResponseEntity.ok(noticiaMapper.toAdminResponse(noticia));
	}

	@DeleteMapping("/{publicId}")
	@PreAuthorize("hasRole('ADMIN')")
	@Operation(summary = "Remove logicamente uma notícia")
	@ApiResponses({
			@ApiResponse(responseCode = "204", description = "Notícia removida"),
			@ApiResponse(responseCode = "401", description = "Bearer ausente ou inválido"),
			@ApiResponse(responseCode = "403", description = "Acesso restrito a administradores"),
			@ApiResponse(responseCode = "404", description = "Notícia não encontrada"),
			@ApiResponse(responseCode = "409", description = "Versão em conflito")
	})
	public ResponseEntity<Void> remover(@PathVariable UUID publicId,
			@RequestParam(required = false) Long versao, Authentication authentication) {
		noticiaService.remover(publicId, versao, resolverAutorId(authentication));
		return ResponseEntity.noContent().build();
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
