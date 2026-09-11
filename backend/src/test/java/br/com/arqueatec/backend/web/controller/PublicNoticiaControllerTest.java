package br.com.arqueatec.backend.web.controller;

import br.com.arqueatec.backend.exception.NoticiaPaginacaoInvalidaException;
import br.com.arqueatec.backend.exception.ResourceNotFoundException;
import br.com.arqueatec.backend.observability.CorrelationContext;
import br.com.arqueatec.backend.config.PropertiesConfig;
import br.com.arqueatec.backend.service.NoticiaPagePolicy;
import br.com.arqueatec.backend.service.NoticiaService;
import br.com.arqueatec.backend.web.dto.noticia.NoticiaMapper;
import br.com.arqueatec.backend.web.dto.noticia.NoticiaPageResponse;
import br.com.arqueatec.backend.web.dto.noticia.PublicNoticiaResponse;
import br.com.arqueatec.backend.web.handler.GlobalExceptionHandler;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = PublicNoticiaController.class)
@AutoConfigureMockMvc(addFilters = false)
@Import({GlobalExceptionHandler.class, CorrelationContext.class, PropertiesConfig.class})
class PublicNoticiaControllerTest {

	@Autowired
	private MockMvc mockMvc;

	@MockitoBean
	private NoticiaService noticiaService;

	@MockitoBean
	private NoticiaMapper noticiaMapper;

	@MockitoBean
	private NoticiaPagePolicy pagePolicy;

	@Test
	void deveListarSomenteConteudoPublicoComPaginaSegura() throws Exception {
		Pageable pageable = PageRequest.of(1, 10);
		UUID publicId = UUID.randomUUID();
		PublicNoticiaResponse item = new PublicNoticiaResponse(publicId, "noticia-publicada", "inovacao",
				"Título", "Resumo", "Conteúdo", Instant.parse("2026-09-07T12:00:00Z"), null, null, null);
		NoticiaPageResponse<PublicNoticiaResponse> response = new NoticiaPageResponse<>(List.of(item), 1, 10,
				11, 2, false, true);
		when(pagePolicy.pageable(1, 10, "titulo,asc")).thenReturn(pageable);
		when(noticiaService.listarPublicas("inovacao", "tecnologia", pageable))
				.thenReturn(new PageImpl<>(List.of()));
		when(noticiaMapper.toPublicPage(org.mockito.ArgumentMatchers.any())).thenReturn(response);

		mockMvc.perform(get("/api/v1/public/noticias")
					.param("q", "inovacao")
					.param("tag", "tecnologia")
					.param("page", "1")
					.param("size", "10")
					.param("sort", "titulo,asc"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content[0].slug").value("noticia-publicada"))
				.andExpect(jsonPath("$.page").value(1))
				.andExpect(jsonPath("$.size").value(10));

		verify(pagePolicy).pageable(1, 10, "titulo,asc");
		verify(noticiaService).listarPublicas("inovacao", "tecnologia", pageable);
	}

	@Test
	void deveConsultarDetalhePublicadoPeloSlug() throws Exception {
		UUID publicId = UUID.randomUUID();
		PublicNoticiaResponse response = new PublicNoticiaResponse(publicId, "noticia-publicada", "inovacao",
				"Título", "Resumo", "Conteúdo", Instant.parse("2026-09-07T12:00:00Z"), null, null, null);
		when(noticiaService.buscarPublica("noticia-publicada"))
				.thenReturn(org.mockito.Mockito.mock(br.com.arqueatec.backend.domain.noticia.Noticia.class));
		when(noticiaMapper.toPublicResponse(org.mockito.ArgumentMatchers.any())).thenReturn(response);

		mockMvc.perform(get("/api/v1/public/noticias/noticia-publicada"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.publicId").value(publicId.toString()))
				.andExpect(jsonPath("$.estado").doesNotExist())
				.andExpect(jsonPath("$.versao").doesNotExist());
	}

	@Test
	void deveOcultarRascunhoFuturoOuRemovidoComo404() throws Exception {
		when(noticiaService.buscarPublica("rascunho")).thenThrow(new ResourceNotFoundException("Notícia", "rascunho"));

		mockMvc.perform(get("/api/v1/public/noticias/rascunho"))
				.andExpect(status().isNotFound())
				.andExpect(jsonPath("$.code").value("RESOURCE_NOT_FOUND"));
	}

	@Test
	void deveRetornar400QuandoPoliticaRejeitaPaginacao() throws Exception {
		when(pagePolicy.pageable(null, 101, null)).thenThrow(new NoticiaPaginacaoInvalidaException());

		mockMvc.perform(get("/api/v1/public/noticias").param("size", "101"))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.code").value("NOTICIA_PAGINATION_INVALID"));

		verifyNoInteractions(noticiaService, noticiaMapper);
	}
}
