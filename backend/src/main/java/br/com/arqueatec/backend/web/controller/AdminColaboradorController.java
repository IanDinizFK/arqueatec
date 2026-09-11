package br.com.arqueatec.backend.web.controller;

import br.com.arqueatec.backend.domain.auth.Usuario;
import br.com.arqueatec.backend.domain.colaborador.Colaborador;
import br.com.arqueatec.backend.domain.noticia.EstadoEditorial;
import br.com.arqueatec.backend.repository.UsuarioRepository;
import br.com.arqueatec.backend.security.InvalidCredentialsException;
import br.com.arqueatec.backend.service.ColaboradorPagePolicy;
import br.com.arqueatec.backend.service.ColaboradorService;
import br.com.arqueatec.backend.web.dto.colaborador.AdminColaboradorResponse;
import br.com.arqueatec.backend.web.dto.colaborador.AtualizarColaboradorRequest;
import br.com.arqueatec.backend.web.dto.colaborador.AtualizarEstadoColaboradorRequest;
import br.com.arqueatec.backend.web.dto.colaborador.ColaboradorMapper;
import br.com.arqueatec.backend.web.dto.colaborador.ColaboradorPageResponse;
import br.com.arqueatec.backend.web.dto.colaborador.CriarColaboradorRequest;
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

/** Gestão de colaboradores no backoffice, protegida por ADMIN e ator do JWT. */
@RestController
@RequestMapping(value = "/api/v1/admin/colaboradores", produces = MediaType.APPLICATION_JSON_VALUE)
@SecurityRequirement(name = "bearerAuth")
@Tag(name = "Colaboradores administrativos", description = "Gestão editorial da equipe")
public class AdminColaboradorController {

	private final ColaboradorService colaboradorService;
	private final ColaboradorMapper colaboradorMapper;
	private final ColaboradorPagePolicy pagePolicy;
	private final UsuarioRepository usuarioRepository;

	public AdminColaboradorController(ColaboradorService colaboradorService,
			ColaboradorMapper colaboradorMapper, ColaboradorPagePolicy pagePolicy,
			UsuarioRepository usuarioRepository) {
		this.colaboradorService = Objects.requireNonNull(colaboradorService, "colaboradorService");
		this.colaboradorMapper = Objects.requireNonNull(colaboradorMapper, "colaboradorMapper");
		this.pagePolicy = Objects.requireNonNull(pagePolicy, "pagePolicy");
		this.usuarioRepository = Objects.requireNonNull(usuarioRepository, "usuarioRepository");
	}

	@GetMapping
	@PreAuthorize("hasRole('ADMIN')")
	@Operation(summary = "Lista colaboradores no backoffice")
	@ApiResponses({
			@ApiResponse(responseCode = "200", description = "Página administrativa"),
			@ApiResponse(responseCode = "400", description = "Parâmetros inválidos"),
			@ApiResponse(responseCode = "401", description = "Bearer ausente ou inválido"),
			@ApiResponse(responseCode = "403", description = "Acesso restrito a administradores")
	})
	public ResponseEntity<ColaboradorPageResponse<AdminColaboradorResponse>> listar(
			@RequestParam(required = false) EstadoEditorial estado,
			@RequestParam(name = "q", required = false) String consulta,
			@RequestParam(required = false) Integer page,
			@RequestParam(required = false) Integer size,
			@RequestParam(required = false) String sort) {
		Pageable pageable = pagePolicy.pageable(page, size, sort);
		return ResponseEntity.ok(colaboradorMapper.toAdminPage(
				colaboradorService.listarAdministrativas(estado, consulta, pageable)));
	}

	@GetMapping("/{publicId}")
	@PreAuthorize("hasRole('ADMIN')")
	@Operation(summary = "Consulta um colaborador no backoffice")
	@ApiResponses({
			@ApiResponse(responseCode = "200", description = "Colaborador encontrado"),
			@ApiResponse(responseCode = "401", description = "Bearer ausente ou inválido"),
			@ApiResponse(responseCode = "403", description = "Acesso restrito a administradores"),
			@ApiResponse(responseCode = "404", description = "Colaborador não encontrado")
	})
	public ResponseEntity<AdminColaboradorResponse> buscar(@PathVariable UUID publicId) {
		return ResponseEntity.ok(colaboradorMapper.toAdminResponse(
				colaboradorService.buscarAdministrativa(publicId)));
	}

	@PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE)
	@PreAuthorize("hasRole('ADMIN')")
	@Operation(summary = "Cria um colaborador editorial")
	@ApiResponses({
			@ApiResponse(responseCode = "201", description = "Colaborador criado"),
			@ApiResponse(responseCode = "400", description = "Dados editoriais inválidos"),
			@ApiResponse(responseCode = "401", description = "Bearer ausente ou inválido"),
			@ApiResponse(responseCode = "403", description = "Acesso restrito a administradores"),
			@ApiResponse(responseCode = "409", description = "Slug ou imagem em conflito")
	})
	public ResponseEntity<AdminColaboradorResponse> criar(@Valid @RequestBody CriarColaboradorRequest request,
			Authentication authentication) {
		Colaborador colaborador = colaboradorService.criar(request.slug(), request.nome(), request.funcao(),
				request.credenciais(), request.biografia(), request.imagemPublicId(), request.imagemAlt(),
				request.posicaoImagem(), request.urlSocial(), request.publicacaoAutorizada(), request.ordem(),
				request.estado(), resolverAutorId(authentication));
		return ResponseEntity.status(HttpStatus.CREATED).body(colaboradorMapper.toAdminResponse(colaborador));
	}

	@PutMapping(value = "/{publicId}", consumes = MediaType.APPLICATION_JSON_VALUE)
	@PreAuthorize("hasRole('ADMIN')")
	@Operation(summary = "Atualiza um colaborador com lock otimista")
	@ApiResponses({
			@ApiResponse(responseCode = "200", description = "Colaborador atualizado"),
			@ApiResponse(responseCode = "400", description = "Dados editoriais inválidos"),
			@ApiResponse(responseCode = "401", description = "Bearer ausente ou inválido"),
			@ApiResponse(responseCode = "403", description = "Acesso restrito a administradores"),
			@ApiResponse(responseCode = "404", description = "Colaborador não encontrado"),
			@ApiResponse(responseCode = "409", description = "Slug, imagem ou versão em conflito")
	})
	public ResponseEntity<AdminColaboradorResponse> atualizar(@PathVariable UUID publicId,
			@Valid @RequestBody AtualizarColaboradorRequest request, Authentication authentication) {
		Colaborador colaborador = colaboradorService.atualizar(publicId, request.versao(), request.slug(),
				request.nome(), request.funcao(), request.credenciais(), request.biografia(),
				request.imagemPublicId(), request.imagemAlt(), request.posicaoImagem(), request.urlSocial(),
				request.publicacaoAutorizada(), request.ordem(), request.estado(), resolverAutorId(authentication));
		return ResponseEntity.ok(colaboradorMapper.toAdminResponse(colaborador));
	}

	@PatchMapping(value = "/{publicId}/estado", consumes = MediaType.APPLICATION_JSON_VALUE)
	@PreAuthorize("hasRole('ADMIN')")
	@Operation(summary = "Altera o estado editorial do colaborador")
	@ApiResponses({
			@ApiResponse(responseCode = "200", description = "Estado alterado"),
			@ApiResponse(responseCode = "400", description = "Estado ou versão inválidos"),
			@ApiResponse(responseCode = "401", description = "Bearer ausente ou inválido"),
			@ApiResponse(responseCode = "403", description = "Acesso restrito a administradores"),
			@ApiResponse(responseCode = "404", description = "Colaborador não encontrado"),
			@ApiResponse(responseCode = "409", description = "Versão ou transição em conflito")
	})
	public ResponseEntity<AdminColaboradorResponse> alterarEstado(@PathVariable UUID publicId,
			@Valid @RequestBody AtualizarEstadoColaboradorRequest request, Authentication authentication) {
		Colaborador colaborador = colaboradorService.alterarEstado(publicId, request.estado(), request.versao(),
				resolverAutorId(authentication));
		return ResponseEntity.ok(colaboradorMapper.toAdminResponse(colaborador));
	}

	@DeleteMapping("/{publicId}")
	@PreAuthorize("hasRole('ADMIN')")
	@Operation(summary = "Remove logicamente um colaborador")
	@ApiResponses({
			@ApiResponse(responseCode = "204", description = "Colaborador removido"),
			@ApiResponse(responseCode = "401", description = "Bearer ausente ou inválido"),
			@ApiResponse(responseCode = "403", description = "Acesso restrito a administradores"),
			@ApiResponse(responseCode = "404", description = "Colaborador não encontrado"),
			@ApiResponse(responseCode = "409", description = "Versão em conflito")
	})
	public ResponseEntity<Void> remover(@PathVariable UUID publicId,
			@RequestParam(required = false) Long versao, Authentication authentication) {
		colaboradorService.remover(publicId, versao, resolverAutorId(authentication));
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
