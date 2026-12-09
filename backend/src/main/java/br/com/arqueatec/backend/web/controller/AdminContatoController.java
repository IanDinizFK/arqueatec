package br.com.arqueatec.backend.web.controller;

import br.com.arqueatec.backend.domain.auth.Usuario;
import br.com.arqueatec.backend.domain.contato.*;
import br.com.arqueatec.backend.repository.UsuarioRepository;
import br.com.arqueatec.backend.security.InvalidCredentialsException;
import br.com.arqueatec.backend.service.AdminContatoService;
import br.com.arqueatec.backend.service.ContatoPagePolicy;
import br.com.arqueatec.backend.service.contato.ContatoExportacaoPreparada;
import br.com.arqueatec.backend.service.contato.ContatoExportacaoService;
import br.com.arqueatec.backend.service.contato.FiltroContato;
import br.com.arqueatec.backend.web.dto.contato.*;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.StreamingResponseBody;

import java.time.Instant;
import java.util.Objects;
import java.util.UUID;

@RestController
@RequestMapping(value="/api/v1/admin/contatos",produces=MediaType.APPLICATION_JSON_VALUE)
@PreAuthorize("hasRole('ADMIN')")
@SecurityRequirement(name="bearerAuth")
@Tag(name="Contatos administrativos")
public class AdminContatoController {
	private final AdminContatoService service; private final ContatoExportacaoService exportacaoService; private final ContatoMapper mapper; private final ContatoPagePolicy pagePolicy; private final UsuarioRepository usuarioRepository;
	public AdminContatoController(AdminContatoService service,ContatoExportacaoService exportacaoService,ContatoMapper mapper,ContatoPagePolicy pagePolicy,UsuarioRepository usuarioRepository){this.service=service;this.exportacaoService=exportacaoService;this.mapper=mapper;this.pagePolicy=pagePolicy;this.usuarioRepository=usuarioRepository;}
	@GetMapping @Operation(summary="Lista solicitações de contato")
	@ApiResponses({
			@ApiResponse(responseCode="200",description="Página de contatos"),
			@ApiResponse(responseCode="400",description="Filtro, paginação ou período (inicio > fim) inválido"),
			@ApiResponse(responseCode="401",description="Bearer ausente ou inválido"),
			@ApiResponse(responseCode="403",description="Perfil sem permissão administrativa")})
	public ContatoPageResponse<AdminContatoResponse> listar(@RequestParam(required=false) StatusAtendimento status,
			@RequestParam(required=false) StatusEmail emailStatus,@RequestParam(required=false) MotivoContato motivo,@RequestParam(required=false) PerfilContato perfil,
			@RequestParam(required=false) @DateTimeFormat(iso=DateTimeFormat.ISO.DATE_TIME) Instant inicio,
			@RequestParam(required=false) @DateTimeFormat(iso=DateTimeFormat.ISO.DATE_TIME) Instant fim,@RequestParam(required=false) Integer page,@RequestParam(required=false) Integer size){
		return mapper.toPage(service.listar(status,emailStatus,motivo,perfil,inicio,fim,pagePolicy.pageable(page,size)));
	}
	@GetMapping(value="/exportacao",produces={"text/csv",MediaType.ALL_VALUE})
	@Operation(summary="Exporta contatos filtrados em CSV (UTF-8 com BOM, separador ';')",
			description="Contém dados pessoais. Limite de 5000 contatos por exportação; cada exportação é registrada e auditada antes do envio.")
	@ApiResponses({
			@ApiResponse(responseCode="200",description="Arquivo CSV em streaming",content=@io.swagger.v3.oas.annotations.media.Content(mediaType="text/csv")),
			@ApiResponse(responseCode="400",description="Filtro ou período (inicio > fim) inválido"),
			@ApiResponse(responseCode="401",description="Bearer ausente ou inválido"),
			@ApiResponse(responseCode="403",description="Perfil sem permissão administrativa"),
			@ApiResponse(responseCode="422",description="EXPORT_LIMIT_EXCEEDED: mais de 5000 contatos; propriedades limite e encontrados")})
	public ResponseEntity<StreamingResponseBody> exportar(@RequestParam(required=false) StatusAtendimento status,
			@RequestParam(required=false) StatusEmail emailStatus,@RequestParam(required=false) MotivoContato motivo,@RequestParam(required=false) PerfilContato perfil,
			@RequestParam(required=false) @DateTimeFormat(iso=DateTimeFormat.ISO.DATE_TIME) Instant inicio,
			@RequestParam(required=false) @DateTimeFormat(iso=DateTimeFormat.ISO.DATE_TIME) Instant fim,Authentication authentication){
		ContatoExportacaoPreparada preparada=exportacaoService.preparar(new FiltroContato(status,emailStatus,motivo,perfil,inicio,fim),resolverAutorId(authentication));
		StreamingResponseBody corpo=saida->exportacaoService.escrever(preparada,saida);
		return ResponseEntity.ok()
				.header(HttpHeaders.CONTENT_TYPE,"text/csv; charset=UTF-8")
				.header(HttpHeaders.CONTENT_DISPOSITION,ContentDisposition.attachment().filename(preparada.nomeArquivo()).build().toString())
				.cacheControl(CacheControl.noStore())
				.header("X-Content-Type-Options","nosniff")
				.body(corpo);
	}
	@GetMapping("/{protocolo}") @Operation(summary="Consulta uma solicitação de contato")
	public AdminContatoResponse buscar(@PathVariable UUID protocolo){return mapper.toAdmin(service.buscar(protocolo));}
	@PatchMapping(value="/{protocolo}/status",consumes=MediaType.APPLICATION_JSON_VALUE) @Operation(summary="Altera o estado do atendimento")
	public AdminContatoResponse alterarStatus(@PathVariable UUID protocolo,@Valid @RequestBody AtualizarStatusContatoRequest request,Authentication authentication){return mapper.toAdmin(service.alterarStatus(protocolo,request.status(),request.versao(),resolverAutorId(authentication)));}
	@PostMapping("/{protocolo}/reprocessar-email") @ResponseStatus(HttpStatus.ACCEPTED) @Operation(summary="Reprocessa uma notificação de e-mail falha")
	public void reprocessar(@PathVariable UUID protocolo,Authentication authentication){service.reprocessar(protocolo,resolverAutorId(authentication));}
	private Long resolverAutorId(Authentication authentication){String subject=authentication==null?null:authentication.getName();if(subject==null||subject.isBlank())throw new InvalidCredentialsException();try{return usuarioRepository.findByPublicIdAndAtivoIsTrueAndExcluidoEmIsNull(UUID.fromString(subject)).map(Usuario::getId).filter(Objects::nonNull).orElseThrow(InvalidCredentialsException::new);}catch(IllegalArgumentException exception){throw new InvalidCredentialsException();}}
}
