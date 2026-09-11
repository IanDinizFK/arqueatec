package br.com.arqueatec.backend.web.controller;

import br.com.arqueatec.backend.service.SolicitacaoContatoService;
import br.com.arqueatec.backend.web.dto.contato.ContatoRecebidoResponse;
import br.com.arqueatec.backend.web.dto.contato.CriarContatoRequest;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping(value="/api/v1/public/contatos",produces=MediaType.APPLICATION_JSON_VALUE)
@Tag(name="Contato público")
public class PublicContatoController {
	private final SolicitacaoContatoService service;
	public PublicContatoController(SolicitacaoContatoService service){this.service=service;}
	@PostMapping(consumes=MediaType.APPLICATION_JSON_VALUE)
	@Operation(summary="Recebe uma solicitação de contato")
	@ApiResponses({@ApiResponse(responseCode="201",description="Solicitação criada"),@ApiResponse(responseCode="200",description="Replay idempotente"),@ApiResponse(responseCode="400",description="Dados inválidos"),@ApiResponse(responseCode="409",description="Chave reutilizada"),@ApiResponse(responseCode="429",description="Limite excedido")})
	public ResponseEntity<ContatoRecebidoResponse> criar(@RequestHeader("Idempotency-Key") UUID key,
			@Valid @RequestBody CriarContatoRequest request,HttpServletRequest servletRequest){
		var result=service.receber(key,request.toCommand(),servletRequest.getRemoteAddr());
		var contato=result.contato();
		var response=new ContatoRecebidoResponse(contato.getProtocolo(),contato.getStatusAtendimento(),contato.getCriadoEm(),"Até 2 dias úteis");
		return ResponseEntity.status(result.replay()?HttpStatus.OK:HttpStatus.CREATED).body(response);
	}
}
