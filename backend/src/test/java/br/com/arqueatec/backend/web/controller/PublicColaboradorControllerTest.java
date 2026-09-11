package br.com.arqueatec.backend.web.controller;

import br.com.arqueatec.backend.config.PropertiesConfig;
import br.com.arqueatec.backend.exception.ColaboradorPaginacaoInvalidaException;
import br.com.arqueatec.backend.exception.ResourceNotFoundException;
import br.com.arqueatec.backend.observability.CorrelationContext;
import br.com.arqueatec.backend.service.ColaboradorPagePolicy;
import br.com.arqueatec.backend.service.ColaboradorService;
import br.com.arqueatec.backend.web.dto.colaborador.ColaboradorMapper;
import br.com.arqueatec.backend.web.dto.colaborador.ColaboradorPageResponse;
import br.com.arqueatec.backend.web.dto.colaborador.PublicColaboradorResponse;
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

import java.util.List;
import java.util.UUID;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = PublicColaboradorController.class)
@AutoConfigureMockMvc(addFilters = false)
@Import({GlobalExceptionHandler.class, CorrelationContext.class, PropertiesConfig.class})
class PublicColaboradorControllerTest {

	@Autowired
	private MockMvc mockMvc;

	@MockitoBean
	private ColaboradorService colaboradorService;

	@MockitoBean
	private ColaboradorMapper colaboradorMapper;

	@MockitoBean
	private ColaboradorPagePolicy pagePolicy;

	@Test
	void deveListarSomenteConteudoPublicoComPaginaSegura() throws Exception {
		Pageable pageable = PageRequest.of(1, 10);
		UUID publicId = UUID.randomUUID();
		PublicColaboradorResponse item = new PublicColaboradorResponse(publicId, "ana-arquiteta", "Ana",
				"Arquiteta", null, null, null, null, null, null, 2);
		ColaboradorPageResponse<PublicColaboradorResponse> response = new ColaboradorPageResponse<>(List.of(item),
				1, 10, 11, 2, false, true);
		when(pagePolicy.pageable(1, 10, "ordem,asc")).thenReturn(pageable);
		when(colaboradorService.listarPublicas("arquitetura", pageable)).thenReturn(new PageImpl<>(List.of()));
		when(colaboradorMapper.toPublicPage(any())).thenReturn(response);

		mockMvc.perform(get("/api/v1/public/colaboradores")
					.param("q", "arquitetura")
					.param("page", "1")
					.param("size", "10")
					.param("sort", "ordem,asc"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.content[0].slug").value("ana-arquiteta"))
				.andExpect(jsonPath("$.content[0].estado").doesNotExist())
				.andExpect(jsonPath("$.page").value(1))
				.andExpect(jsonPath("$.size").value(10));

		verify(pagePolicy).pageable(1, 10, "ordem,asc");
		verify(colaboradorService).listarPublicas("arquitetura", pageable);
	}

	@Test
	void deveConsultarDetalhePublicadoPeloSlugSemCamposInternos() throws Exception {
		UUID publicId = UUID.randomUUID();
		PublicColaboradorResponse response = new PublicColaboradorResponse(publicId, "ana-arquiteta", "Ana",
				"Arquiteta", null, null, null, null, null, null, 0);
		when(colaboradorService.buscarPublica("ana-arquiteta"))
				.thenReturn(org.mockito.Mockito.mock(br.com.arqueatec.backend.domain.colaborador.Colaborador.class));
		when(colaboradorMapper.toPublicResponse(any())).thenReturn(response);

		mockMvc.perform(get("/api/v1/public/colaboradores/ana-arquiteta"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.publicId").value(publicId.toString()))
				.andExpect(jsonPath("$.estado").doesNotExist())
				.andExpect(jsonPath("$.versao").doesNotExist())
				.andExpect(jsonPath("$.publicacaoAutorizada").doesNotExist());
	}

	@Test
	void deveOcultarColaboradorNaoPublicadoComo404() throws Exception {
		when(colaboradorService.buscarPublica("rascunho"))
				.thenThrow(new ResourceNotFoundException("Colaborador", "rascunho"));

		mockMvc.perform(get("/api/v1/public/colaboradores/rascunho"))
				.andExpect(status().isNotFound())
				.andExpect(jsonPath("$.code").value("RESOURCE_NOT_FOUND"));
	}

	@Test
	void deveRetornar400QuandoPoliticaRejeitaPaginacao() throws Exception {
		when(pagePolicy.pageable(null, 101, null)).thenThrow(new ColaboradorPaginacaoInvalidaException());

		mockMvc.perform(get("/api/v1/public/colaboradores").param("size", "101"))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.code").value("COLABORADOR_PAGINATION_INVALID"));

		verifyNoInteractions(colaboradorService, colaboradorMapper);
	}
}
