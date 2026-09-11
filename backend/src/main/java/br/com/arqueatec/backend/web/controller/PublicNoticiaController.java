package br.com.arqueatec.backend.web.controller;

import br.com.arqueatec.backend.service.NoticiaPagePolicy;
import br.com.arqueatec.backend.service.NoticiaService;
import br.com.arqueatec.backend.web.dto.noticia.NoticiaMapper;
import br.com.arqueatec.backend.web.dto.noticia.NoticiaPageResponse;
import br.com.arqueatec.backend.web.dto.noticia.PublicNoticiaResponse;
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

/** Consulta pública de notícias já filtradas pelo ciclo editorial. */
@RestController
@RequestMapping(value = "/api/v1/public/noticias", produces = MediaType.APPLICATION_JSON_VALUE)
@Tag(name = "Notícias públicas", description = "Conteúdo editorial publicado")
public class PublicNoticiaController {

	private final NoticiaService noticiaService;
	private final NoticiaMapper noticiaMapper;
	private final NoticiaPagePolicy pagePolicy;

	public PublicNoticiaController(NoticiaService noticiaService, NoticiaMapper noticiaMapper,
			NoticiaPagePolicy pagePolicy) {
		this.noticiaService = Objects.requireNonNull(noticiaService, "noticiaService");
		this.noticiaMapper = Objects.requireNonNull(noticiaMapper, "noticiaMapper");
		this.pagePolicy = Objects.requireNonNull(pagePolicy, "pagePolicy");
	}

	@GetMapping
	@Operation(summary = "Lista notícias publicadas", description = "Retorna somente notícias ativas, publicadas e não futuras.")
	@ApiResponses({
			@ApiResponse(responseCode = "200", description = "Página de notícias publicada"),
			@ApiResponse(responseCode = "400", description = "Parâmetros de paginação inválidos")
	})
	public ResponseEntity<NoticiaPageResponse<PublicNoticiaResponse>> listar(
			@Parameter(description = "Texto em slug, título, resumo ou conteúdo")
			@RequestParam(name = "q", required = false) String consulta,
			@RequestParam(required = false) String tag,
			@Parameter(description = "Índice da página, começando em zero")
			@RequestParam(required = false) Integer page,
			@Parameter(description = "Quantidade de itens (máximo 100)")
			@RequestParam(required = false) Integer size,
			@Parameter(description = "Ordenação allowlisted, por exemplo publicacao,desc")
			@RequestParam(required = false) String sort) {
		Pageable pageable = pagePolicy.pageable(page, size, sort);
		return ResponseEntity.ok(noticiaMapper.toPublicPage(noticiaService.listarPublicas(consulta, tag, pageable)));
	}

	@GetMapping("/{slug}")
	@Operation(summary = "Consulta uma notícia publicada pelo slug")
	@ApiResponses({
			@ApiResponse(responseCode = "200", description = "Notícia publicada"),
			@ApiResponse(responseCode = "404", description = "Notícia não publicada, futura ou inexistente")
	})
	public ResponseEntity<PublicNoticiaResponse> buscar(@PathVariable String slug) {
		return ResponseEntity.ok(noticiaMapper.toPublicResponse(noticiaService.buscarPublica(slug)));
	}
}
