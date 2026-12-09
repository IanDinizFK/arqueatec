package br.com.arqueatec.backend.web.controller;

import br.com.arqueatec.backend.config.PropertiesConfig;
import br.com.arqueatec.backend.domain.auth.Usuario;
import br.com.arqueatec.backend.domain.noticia.EstadoEditorial;
import br.com.arqueatec.backend.domain.noticia.FormatoConteudo;
import br.com.arqueatec.backend.exception.ConteudoNoticiaInvalidoException;
import br.com.arqueatec.backend.domain.noticia.Noticia;
import br.com.arqueatec.backend.exception.NoticiaImagemConflitoException;
import br.com.arqueatec.backend.exception.NoticiaSlugConflictException;
import br.com.arqueatec.backend.exception.ResourceNotFoundException;
import br.com.arqueatec.backend.observability.CorrelationContext;
import br.com.arqueatec.backend.repository.UsuarioRepository;
import br.com.arqueatec.backend.service.NoticiaPagePolicy;
import br.com.arqueatec.backend.service.NoticiaService;
import br.com.arqueatec.backend.web.dto.noticia.AdminNoticiaResponse;
import br.com.arqueatec.backend.web.dto.noticia.NoticiaMapper;
import br.com.arqueatec.backend.web.handler.GlobalExceptionHandler;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = AdminNoticiaController.class)
@AutoConfigureMockMvc(addFilters = false)
@Import({GlobalExceptionHandler.class, CorrelationContext.class, PropertiesConfig.class})
class AdminNoticiaControllerTest {

	private static final Long AUTOR_ID = 17L;
	private static final UUID AUTOR_PUBLIC_ID = UUID.randomUUID();
	private static final UUID NOTICIA_PUBLIC_ID = UUID.randomUUID();

	@Autowired
	private MockMvc mockMvc;

	@MockitoBean
	private NoticiaService noticiaService;

	@MockitoBean
	private NoticiaMapper noticiaMapper;

	@MockitoBean
	private NoticiaPagePolicy pagePolicy;

	@MockitoBean
	private UsuarioRepository usuarioRepository;

	private Noticia noticia;
	private AdminNoticiaResponse response;

	@BeforeEach
	void setUp() {
		noticia = org.mockito.Mockito.mock(Noticia.class);
		response = new AdminNoticiaResponse(NOTICIA_PUBLIC_ID, "noticia", "inovacao", "Título", "Resumo",
				"Conteúdo", Instant.parse("2026-09-07T12:00:00Z"), null, null, null, null,
				EstadoEditorial.RASCUNHO, 0, 1);
		Usuario usuario = org.mockito.Mockito.mock(Usuario.class);
		when(usuario.getId()).thenReturn(AUTOR_ID);
		when(usuarioRepository.findByPublicIdAndAtivoIsTrueAndExcluidoEmIsNull(AUTOR_PUBLIC_ID))
				.thenReturn(Optional.of(usuario));
		when(noticiaMapper.toAdminResponse(any(Noticia.class))).thenReturn(response);
	}

	@Test
	void deveCriarCom201EAtorDoSubJwt() throws Exception {
		when(noticiaService.criar(eq("noticia"), eq("inovacao"), eq("Título"), eq("Resumo"), eq("Conteúdo"),
				eq(FormatoConteudo.TEXTO), eq(null), eq(null), eq(null), eq("/noticias/noticia"), eq(0),
				eq(EstadoEditorial.RASCUNHO), eq(AUTOR_ID), eq(null)))
				.thenReturn(noticia);

		mockMvc.perform(post("/api/v1/admin/noticias")
					.contentType(MediaType.APPLICATION_JSON)
					.content("""
							{"slug":"noticia","tag":"inovacao","titulo":"Título","resumo":"Resumo",
							"conteudo":"Conteúdo","destino":"/noticias/noticia"}
							""")
					.principal(authenticationDoAtor()))
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.publicId").value(NOTICIA_PUBLIC_ID.toString()))
				.andExpect(jsonPath("$.estado").value("RASCUNHO"));

		verify(usuarioRepository).findByPublicIdAndAtivoIsTrueAndExcluidoEmIsNull(AUTOR_PUBLIC_ID);
		verify(noticiaService).criar(eq("noticia"), eq("inovacao"), eq("Título"), eq("Resumo"), eq("Conteúdo"),
				eq(FormatoConteudo.TEXTO), eq(null), eq(null), eq(null), eq("/noticias/noticia"), eq(0),
				eq(EstadoEditorial.RASCUNHO), eq(AUTOR_ID), eq(null));
	}

	@Test
	void deveLerAtualizarAlterarEstadoERemoverComCodigosHTTPDoContrato() throws Exception {
		when(noticiaService.buscarAdministrativa(NOTICIA_PUBLIC_ID)).thenReturn(noticia);
		when(noticiaService.atualizar(eq(NOTICIA_PUBLIC_ID), eq(1L), eq("noticia"), eq("inovacao"), eq("Título"),
				eq("Resumo"), eq("Conteúdo"), eq(FormatoConteudo.TEXTO), eq(null), eq(null), eq(null),
				eq("/noticias/noticia"), eq(0), eq(EstadoEditorial.RASCUNHO), eq(AUTOR_ID), eq("Contexto próprio"))).thenReturn(noticia);
		when(noticiaService.alterarEstado(NOTICIA_PUBLIC_ID, EstadoEditorial.PUBLICADO, 1L, AUTOR_ID))
				.thenReturn(noticia);

		mockMvc.perform(get("/api/v1/admin/noticias/{publicId}", NOTICIA_PUBLIC_ID)
					.principal(authenticationDoAtor()))
				.andExpect(status().isOk());
		mockMvc.perform(put("/api/v1/admin/noticias/{publicId}", NOTICIA_PUBLIC_ID)
					.contentType(MediaType.APPLICATION_JSON)
					.content("""
							{"slug":"noticia","tag":"inovacao","titulo":"Título","resumo":"Resumo",
							"conteudo":"Conteúdo","formatoConteudo":"TEXTO","destino":"/noticias/noticia","versao":1,"contextoPublicacao":"Contexto próprio"}
							""")
					.principal(authenticationDoAtor()))
				.andExpect(status().isOk());
		mockMvc.perform(patch("/api/v1/admin/noticias/{publicId}/estado", NOTICIA_PUBLIC_ID)
					.contentType(MediaType.APPLICATION_JSON)
					.content("{\"estado\":\"PUBLICADO\",\"versao\":1}")
					.principal(authenticationDoAtor()))
				.andExpect(status().isOk());
		verify(noticiaService).atualizar(eq(NOTICIA_PUBLIC_ID), eq(1L), eq("noticia"), eq("inovacao"), eq("Título"),
				eq("Resumo"), eq("Conteúdo"), eq(FormatoConteudo.TEXTO), eq(null), eq(null), eq(null),
				eq("/noticias/noticia"), eq(0), eq(EstadoEditorial.RASCUNHO), eq(AUTOR_ID), eq("Contexto próprio"));
		mockMvc.perform(delete("/api/v1/admin/noticias/{publicId}", NOTICIA_PUBLIC_ID)
					.param("versao", "1")
					.principal(authenticationDoAtor()))
				.andExpect(status().isNoContent())
				.andExpect(content().string(""));

		verify(noticiaService).remover(NOTICIA_PUBLIC_ID, 1L, AUTOR_ID);
	}

	@Test
	void deveMapearValidacao404E409() throws Exception {
		mockMvc.perform(post("/api/v1/admin/noticias")
					.contentType(MediaType.APPLICATION_JSON)
					.content("{\"slug\":\"Invalido\",\"tag\":\"tag\",\"titulo\":\"t\",\"resumo\":\"r\",\"conteudo\":\"c\"}")
					.principal(authenticationDoAtor()))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.code").value("VALIDATION_ERROR"));

		when(noticiaService.buscarAdministrativa(NOTICIA_PUBLIC_ID))
				.thenThrow(new ResourceNotFoundException("Notícia", NOTICIA_PUBLIC_ID));
		mockMvc.perform(get("/api/v1/admin/noticias/{publicId}", NOTICIA_PUBLIC_ID)
					.principal(authenticationDoAtor()))
				.andExpect(status().isNotFound());

		when(noticiaService.criar(any(), any(), any(), any(), any(), any(), any(), any(), any(), any(), any(), any(), any(), any()))
				.thenThrow(new NoticiaSlugConflictException());
		mockMvc.perform(post("/api/v1/admin/noticias")
					.contentType(MediaType.APPLICATION_JSON)
					.content("{\"slug\":\"noticia\",\"tag\":\"tag\",\"titulo\":\"Título\",\"resumo\":\"Resumo\",\"conteudo\":\"Conteúdo\"}")
					.principal(authenticationDoAtor()))
				.andExpect(status().isConflict())
				.andExpect(jsonPath("$.code").value("NOTICIA_SLUG_CONFLICT"));

		verify(noticiaService).criar(any(), any(), any(), any(), any(), any(), any(), any(), any(), any(), any(), any(), any(), any());
	}

	@Test
	void deveMapearConflitoDeImagemPara409() throws Exception {
		when(noticiaService.criar(any(), any(), any(), any(), any(), any(), any(), any(), any(), any(), any(), any(), any(), any()))
				.thenThrow(new NoticiaImagemConflitoException());

		mockMvc.perform(post("/api/v1/admin/noticias")
					.contentType(MediaType.APPLICATION_JSON)
					.content("{\"slug\":\"noticia\",\"tag\":\"tag\",\"titulo\":\"Título\",\"resumo\":\"Resumo\",\"conteudo\":\"Conteúdo\"}")
					.principal(authenticationDoAtor()))
				.andExpect(status().isConflict())
				.andExpect(jsonPath("$.code").value("NOTICIA_IMAGE_CONFLICT"));

		verifyNoInteractions(noticiaMapper);
	}

	private static UsernamePasswordAuthenticationToken authenticationDoAtor() {
		return new UsernamePasswordAuthenticationToken(AUTOR_PUBLIC_ID.toString(), "jwt",
				List.of(() -> "ROLE_ADMIN"));
	}

	@Test
	void deveDevolver400ComCaminhoDoCampoQuandoDocumentoForInvalido() throws Exception {
		when(noticiaService.criar(any(), any(), any(), any(), any(), any(), any(), any(), any(), any(), any(), any(), any(), any()))
				.thenThrow(new ConteudoNoticiaInvalidoException(java.util.List.of(
						new ConteudoNoticiaInvalidoException.CampoInvalido("conteudo.content[0].type", "Tipo de bloco não permitido."))));

		mockMvc.perform(post("/api/v1/admin/noticias")
					.contentType(MediaType.APPLICATION_JSON)
					.content("{\"slug\":\"noticia\",\"tag\":\"tag\",\"titulo\":\"Título\",\"resumo\":\"Resumo\","
							+ "\"formatoConteudo\":\"DOCUMENTO_V1\",\"conteudo\":\"{\\\"type\\\":\\\"doc\\\"}\"}")
					.principal(authenticationDoAtor()))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
				.andExpect(jsonPath("$.fieldErrors[0].field").value("conteudo.content[0].type"));

		verify(noticiaService).criar(eq("noticia"), eq("tag"), eq("Título"), eq("Resumo"), eq("{\"type\":\"doc\"}"),
				eq(FormatoConteudo.DOCUMENTO_V1), any(), any(), any(), any(), any(), any(), any(), any());
	}
}
