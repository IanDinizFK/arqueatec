package br.com.arqueatec.backend.web.controller;

import br.com.arqueatec.backend.config.PropertiesConfig;
import br.com.arqueatec.backend.domain.auth.Usuario;
import br.com.arqueatec.backend.domain.colaborador.Colaborador;
import br.com.arqueatec.backend.domain.noticia.EstadoEditorial;
import br.com.arqueatec.backend.exception.ColaboradorSlugConflictException;
import br.com.arqueatec.backend.exception.ResourceNotFoundException;
import br.com.arqueatec.backend.observability.CorrelationContext;
import br.com.arqueatec.backend.repository.UsuarioRepository;
import br.com.arqueatec.backend.service.ColaboradorPagePolicy;
import br.com.arqueatec.backend.service.ColaboradorService;
import br.com.arqueatec.backend.web.dto.colaborador.AdminColaboradorResponse;
import br.com.arqueatec.backend.web.dto.colaborador.ColaboradorMapper;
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

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyBoolean;
import static org.mockito.ArgumentMatchers.eq;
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

@WebMvcTest(controllers = AdminColaboradorController.class)
@AutoConfigureMockMvc(addFilters = false)
@Import({GlobalExceptionHandler.class, CorrelationContext.class, PropertiesConfig.class})
class AdminColaboradorControllerTest {

	private static final Long AUTOR_ID = 17L;
	private static final UUID AUTOR_PUBLIC_ID = UUID.randomUUID();
	private static final UUID COLABORADOR_PUBLIC_ID = UUID.randomUUID();

	@Autowired
	private MockMvc mockMvc;


	@MockitoBean
	private ColaboradorService colaboradorService;

	@MockitoBean
	private ColaboradorMapper colaboradorMapper;

	@MockitoBean
	private ColaboradorPagePolicy pagePolicy;

	@MockitoBean
	private UsuarioRepository usuarioRepository;

	private Colaborador colaborador;
	private AdminColaboradorResponse response;

	@BeforeEach
	void setUp() {
		colaborador = org.mockito.Mockito.mock(Colaborador.class);
		response = new AdminColaboradorResponse(COLABORADOR_PUBLIC_ID, "ana-arquiteta", "Ana", "Arquiteta",
				null, null, null, null, null, null, null, false, EstadoEditorial.RASCUNHO, 0, 1);
		Usuario usuario = org.mockito.Mockito.mock(Usuario.class);
		when(usuario.getId()).thenReturn(AUTOR_ID);
		when(usuarioRepository.findByPublicIdAndAtivoIsTrueAndExcluidoEmIsNull(AUTOR_PUBLIC_ID))
				.thenReturn(Optional.of(usuario));
		when(colaboradorMapper.toAdminResponse(any(Colaborador.class))).thenReturn(response);
	}


	@Test
	void deveCriarCom201EAtorDoSubJwt() throws Exception {
		when(colaboradorService.criar(eq("ana-arquiteta"), eq("Ana"), eq("Arquiteta"), eq(null), eq(null),
				eq(null), eq(null), eq(null), eq(null), eq(false), eq(0), eq(EstadoEditorial.RASCUNHO), eq(AUTOR_ID)))
				.thenReturn(colaborador);

		mockMvc.perform(post("/api/v1/admin/colaboradores")
					.contentType(MediaType.APPLICATION_JSON)
					.content("{\"slug\":\"ana-arquiteta\",\"nome\":\"Ana\",\"funcao\":\"Arquiteta\"}")
					.principal(authenticationDoAtor()))
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.publicId").value(COLABORADOR_PUBLIC_ID.toString()))
				.andExpect(jsonPath("$.estado").value("RASCUNHO"));

		verify(usuarioRepository).findByPublicIdAndAtivoIsTrueAndExcluidoEmIsNull(AUTOR_PUBLIC_ID);
		verify(colaboradorService).criar(eq("ana-arquiteta"), eq("Ana"), eq("Arquiteta"), eq(null), eq(null),
				eq(null), eq(null), eq(null), eq(null), eq(false), eq(0), eq(EstadoEditorial.RASCUNHO), eq(AUTOR_ID));
	}

	@Test
	void deveLerAtualizarAlterarEstadoERemoverComCodigosHTTPDoContrato() throws Exception {
		when(colaboradorService.buscarAdministrativa(COLABORADOR_PUBLIC_ID)).thenReturn(colaborador);
		when(colaboradorService.atualizar(eq(COLABORADOR_PUBLIC_ID), eq(1L), eq("ana-arquiteta"), eq("Ana"),
				eq("Arquiteta"), eq(null), eq(null), eq(null), eq(null), eq(null), eq(null), eq(false), eq(0),
				eq(null), eq(AUTOR_ID))).thenReturn(colaborador);
		when(colaboradorService.alterarEstado(COLABORADOR_PUBLIC_ID, EstadoEditorial.PUBLICADO, 1L, AUTOR_ID))
				.thenReturn(colaborador);

		mockMvc.perform(get("/api/v1/admin/colaboradores/{publicId}", COLABORADOR_PUBLIC_ID)
					.principal(authenticationDoAtor()))
				.andExpect(status().isOk());
		mockMvc.perform(put("/api/v1/admin/colaboradores/{publicId}", COLABORADOR_PUBLIC_ID)
					.contentType(MediaType.APPLICATION_JSON)
					.content("{\"slug\":\"ana-arquiteta\",\"nome\":\"Ana\",\"funcao\":\"Arquiteta\",\"versao\":1}")
					.principal(authenticationDoAtor()))
				.andExpect(status().isOk());
		mockMvc.perform(patch("/api/v1/admin/colaboradores/{publicId}/estado", COLABORADOR_PUBLIC_ID)
					.contentType(MediaType.APPLICATION_JSON)
					.content("{\"estado\":\"PUBLICADO\",\"versao\":1}")
					.principal(authenticationDoAtor()))
				.andExpect(status().isOk());
		mockMvc.perform(delete("/api/v1/admin/colaboradores/{publicId}", COLABORADOR_PUBLIC_ID)
					.param("versao", "1")
					.principal(authenticationDoAtor()))
				.andExpect(status().isNoContent())
				.andExpect(content().string(""));

		verify(colaboradorService).remover(COLABORADOR_PUBLIC_ID, 1L, AUTOR_ID);
	}

	@Test
	void deveMapearValidacao404E409() throws Exception {
		mockMvc.perform(post("/api/v1/admin/colaboradores")
					.contentType(MediaType.APPLICATION_JSON)
					.content("{\"slug\":\"Invalido\",\"nome\":\"Ana\",\"funcao\":\"Arquiteta\"}")
					.principal(authenticationDoAtor()))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.code").value("VALIDATION_ERROR"));

		when(colaboradorService.buscarAdministrativa(COLABORADOR_PUBLIC_ID))
				.thenThrow(new ResourceNotFoundException("Colaborador", COLABORADOR_PUBLIC_ID));
		mockMvc.perform(get("/api/v1/admin/colaboradores/{publicId}", COLABORADOR_PUBLIC_ID)
					.principal(authenticationDoAtor()))
				.andExpect(status().isNotFound());

		when(colaboradorService.criar(any(), any(), any(), any(), any(), any(), any(), any(), any(), anyBoolean(), any(), any(), any()))
				.thenThrow(new ColaboradorSlugConflictException());
		mockMvc.perform(post("/api/v1/admin/colaboradores")
					.contentType(MediaType.APPLICATION_JSON)
					.content("{\"slug\":\"ana-arquiteta\",\"nome\":\"Ana\",\"funcao\":\"Arquiteta\"}")
					.principal(authenticationDoAtor()))
				.andExpect(status().isConflict())
				.andExpect(jsonPath("$.code").value("COLABORADOR_SLUG_CONFLICT"));

		verifyNoInteractions(colaboradorMapper);
	}

	private static UsernamePasswordAuthenticationToken authenticationDoAtor() {
		return new UsernamePasswordAuthenticationToken(AUTOR_PUBLIC_ID.toString(), "jwt",
				List.of(() -> "ROLE_ADMIN"));
	}
}
