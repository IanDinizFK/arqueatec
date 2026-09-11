package br.com.arqueatec.backend.web.controller;

import br.com.arqueatec.backend.service.ColaboradorPagePolicy;
import br.com.arqueatec.backend.service.ColaboradorService;
import br.com.arqueatec.backend.web.dto.colaborador.ColaboradorMapper;
import br.com.arqueatec.backend.web.dto.colaborador.ColaboradorPageResponse;
import br.com.arqueatec.backend.web.dto.colaborador.PublicColaboradorResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.data.domain.Pageable;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.Objects;

/** Leitura anônima dos perfis publicados e autorizados. */
@RestController
@RequestMapping(value = "/api/v1/public/colaboradores", produces = MediaType.APPLICATION_JSON_VALUE)
@Tag(name = "Colaboradores públicos", description = "Perfis publicados da equipe")
public class PublicColaboradorController {

	private final ColaboradorService colaboradorService;
	private final ColaboradorMapper colaboradorMapper;
	private final ColaboradorPagePolicy pagePolicy;

	public PublicColaboradorController(ColaboradorService colaboradorService,
			ColaboradorMapper colaboradorMapper, ColaboradorPagePolicy pagePolicy) {
		this.colaboradorService = Objects.requireNonNull(colaboradorService, "colaboradorService");
		this.colaboradorMapper = Objects.requireNonNull(colaboradorMapper, "colaboradorMapper");
		this.pagePolicy = Objects.requireNonNull(pagePolicy, "pagePolicy");
	}

	@GetMapping
	@Operation(summary = "Lista colaboradores publicados",
			description = "Retorna somente perfis ativos, publicados e autorizados, com paginação segura.")
	@ApiResponses({
			@ApiResponse(responseCode = "200", description = "Página pública de colaboradores"),
			@ApiResponse(responseCode = "400", description = "Parâmetros de paginação ou ordenação inválidos")
	})
	public ResponseEntity<ColaboradorPageResponse<PublicColaboradorResponse>> listar(
			@Parameter(description = "Texto em nome, função, credenciais ou biografia")
			@RequestParam(name = "q", required = false) String consulta,
			@Parameter(description = "Índice da página, iniciando em zero")
			@RequestParam(required = false) Integer page,
			@Parameter(description = "Quantidade de itens por página, no máximo 100")
			@RequestParam(required = false) Integer size,
			@Parameter(description = "Campo e direção permitidos, por exemplo ordem,asc")
			@RequestParam(required = false) String sort) {
		Pageable pageable = pagePolicy.pageable(page, size, sort);
		return ResponseEntity.ok(colaboradorMapper.toPublicPage(
				colaboradorService.listarPublicas(consulta, pageable)));
	}

	@GetMapping("/{slug}")
	@Operation(summary = "Consulta um colaborador publicado pelo slug")
	@ApiResponses({
			@ApiResponse(responseCode = "200", description = "Colaborador publicado encontrado"),
			@ApiResponse(responseCode = "404", description = "Colaborador não encontrado ou não publicado")
	})
	public ResponseEntity<PublicColaboradorResponse> buscar(
			@Parameter(description = "Slug público do colaborador") @PathVariable String slug) {
		return ResponseEntity.ok(colaboradorMapper.toPublicResponse(
				colaboradorService.buscarPublica(slug)));
	}
}
