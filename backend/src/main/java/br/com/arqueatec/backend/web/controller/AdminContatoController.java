package br.com.arqueatec.backend.web.controller;

import br.com.arqueatec.backend.domain.auth.Usuario;
import br.com.arqueatec.backend.domain.contato.*;
import br.com.arqueatec.backend.repository.UsuarioRepository;
import br.com.arqueatec.backend.security.InvalidCredentialsException;
import br.com.arqueatec.backend.service.AdminContatoService;
import br.com.arqueatec.backend.service.ContatoPagePolicy;
import br.com.arqueatec.backend.web.dto.contato.*;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.Objects;
import java.util.UUID;

@RestController
@RequestMapping(value="/api/v1/admin/contatos",produces=MediaType.APPLICATION_JSON_VALUE)
@PreAuthorize("hasRole('ADMIN')")
@SecurityRequirement(name="bearerAuth")
@Tag(name="Contatos administrativos")
public class AdminContatoController {
	private final AdminContatoService service; private final ContatoMapper mapper; private final ContatoPagePolicy pagePolicy; private final UsuarioRepository usuarioRepository;
	public AdminContatoController(AdminContatoService service,ContatoMapper mapper,ContatoPagePolicy pagePolicy,UsuarioRepository usuarioRepository){this.service=service;this.mapper=mapper;this.pagePolicy=pagePolicy;this.usuarioRepository=usuarioRepository;}
	@GetMapping @Operation(summary="Lista solicitações de contato")
	public ContatoPageResponse<AdminContatoResponse> listar(@RequestParam(required=false) StatusAtendimento status,
			@RequestParam(required=false) StatusEmail emailStatus,@RequestParam(required=false) @DateTimeFormat(iso=DateTimeFormat.ISO.DATE_TIME) Instant inicio,
			@RequestParam(required=false) @DateTimeFormat(iso=DateTimeFormat.ISO.DATE_TIME) Instant fim,@RequestParam(required=false) Integer page,@RequestParam(required=false) Integer size){
		return mapper.toPage(service.listar(status,emailStatus,inicio,fim,pagePolicy.pageable(page,size)));
	}
	@GetMapping("/{protocolo}") @Operation(summary="Consulta uma solicitação de contato")
	public AdminContatoResponse buscar(@PathVariable UUID protocolo){return mapper.toAdmin(service.buscar(protocolo));}
	@PatchMapping(value="/{protocolo}/status",consumes=MediaType.APPLICATION_JSON_VALUE) @Operation(summary="Altera o estado do atendimento")
	public AdminContatoResponse alterarStatus(@PathVariable UUID protocolo,@Valid @RequestBody AtualizarStatusContatoRequest request,Authentication authentication){return mapper.toAdmin(service.alterarStatus(protocolo,request.status(),request.versao(),resolverAutorId(authentication)));}
	@PostMapping("/{protocolo}/reprocessar-email") @ResponseStatus(HttpStatus.ACCEPTED) @Operation(summary="Reprocessa uma notificação de e-mail falha")
	public void reprocessar(@PathVariable UUID protocolo,Authentication authentication){service.reprocessar(protocolo,resolverAutorId(authentication));}
	private Long resolverAutorId(Authentication authentication){String subject=authentication==null?null:authentication.getName();if(subject==null||subject.isBlank())throw new InvalidCredentialsException();try{return usuarioRepository.findByPublicIdAndAtivoIsTrueAndExcluidoEmIsNull(UUID.fromString(subject)).map(Usuario::getId).filter(Objects::nonNull).orElseThrow(InvalidCredentialsException::new);}catch(IllegalArgumentException exception){throw new InvalidCredentialsException();}}
}
