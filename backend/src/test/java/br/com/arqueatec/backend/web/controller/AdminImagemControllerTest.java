package br.com.arqueatec.backend.web.controller;

import br.com.arqueatec.backend.domain.auth.Usuario;
import br.com.arqueatec.backend.domain.imagem.Imagem;
import br.com.arqueatec.backend.config.PropertiesConfig;
import br.com.arqueatec.backend.exception.ImageInUseException;
import br.com.arqueatec.backend.exception.ImageTooLargeException;
import br.com.arqueatec.backend.exception.ImageTypeUnsupportedException;
import br.com.arqueatec.backend.exception.ResourceNotFoundException;
import br.com.arqueatec.backend.observability.CorrelationContext;
import br.com.arqueatec.backend.repository.UsuarioRepository;
import br.com.arqueatec.backend.service.ImagemService;
import br.com.arqueatec.backend.web.dto.imagem.ImagemResponse;
import br.com.arqueatec.backend.web.handler.GlobalExceptionHandler;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.beans.factory.annotation.Autowired;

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
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = AdminImagemController.class)
@AutoConfigureMockMvc(addFilters = false)
@Import({GlobalExceptionHandler.class, CorrelationContext.class, PropertiesConfig.class})
class AdminImagemControllerTest {

	private static final Long AUTOR_ID = 17L;
	private static final UUID AUTOR_PUBLIC_ID = UUID.randomUUID();
	private static final UUID IMAGEM_PUBLIC_ID = UUID.randomUUID();

	@Autowired
	private MockMvc mockMvc;

	@MockitoBean
	private ImagemService imagemService;

	@MockitoBean
	private UsuarioRepository usuarioRepository;

	private Imagem imagem;

	@BeforeEach
	void setUp() {
		imagem = Imagem.criar(IMAGEM_PUBLIC_ID, IMAGEM_PUBLIC_ID + ".png", "image/png", 3, 1, 1,
				"a".repeat(64), AUTOR_ID);
		Usuario usuario = org.mockito.Mockito.mock(Usuario.class);
		when(usuario.getId()).thenReturn(AUTOR_ID);
		when(usuarioRepository.findByPublicIdAndAtivoIsTrueAndExcluidoEmIsNull(AUTOR_PUBLIC_ID))
				.thenReturn(Optional.of(usuario));
	}

	@Test
	void deveArmazenarMultipartComAtorDoJwtSemAceitarAutorDoCliente() throws Exception {
		when(imagemService.armazenar(any(), eq(AUTOR_ID))).thenReturn(imagem);
		MockMultipartFile arquivo = new MockMultipartFile("arquivo", "cliente.png", "image/png",
				new byte[] {1, 2, 3});

		mockMvc.perform(multipart("/api/v1/admin/imagens")
					.file(arquivo)
					.param("autorId", "999999")
					.principal(authenticationDoAtor()))
				.andExpect(status().isCreated())
				.andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
				.andExpect(jsonPath("$.publicId").value(IMAGEM_PUBLIC_ID.toString()))
				.andExpect(jsonPath("$.url").value("/api/v1/public/imagens/" + IMAGEM_PUBLIC_ID))
				.andExpect(jsonPath("$.storageKey").doesNotExist())
				.andExpect(jsonPath("$.path").doesNotExist());

		verify(imagemService).armazenar(any(), eq(AUTOR_ID));
	}

	@Test
	void deveBuscarMetadadosAdministrativos() throws Exception {
		when(imagemService.buscarAdministrativa(IMAGEM_PUBLIC_ID)).thenReturn(imagem);

		mockMvc.perform(get("/api/v1/admin/imagens/{publicId}", IMAGEM_PUBLIC_ID))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.publicId").value(IMAGEM_PUBLIC_ID.toString()))
				.andExpect(jsonPath("$.contentType").value("image/png"))
				.andExpect(jsonPath("$.storageKey").doesNotExist());

		verify(imagemService).buscarAdministrativa(IMAGEM_PUBLIC_ID);
	}

	@Test
	void deveRemoverComAtorDoJwtERetornar204() throws Exception {
		mockMvc.perform(delete("/api/v1/admin/imagens/{publicId}", IMAGEM_PUBLIC_ID)
					.principal(authenticationDoAtor()))
				.andExpect(status().isNoContent())
				.andExpect(content().string(""));

		verify(imagemService).remover(IMAGEM_PUBLIC_ID, AUTOR_ID);
	}

	@Test
	void deveRetornar400QuandoMultipartNaoContemArquivo() throws Exception {
		mockMvc.perform(multipart("/api/v1/admin/imagens")
					.principal(authenticationDoAtor()))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.code").value("BAD_REQUEST"));

		verifyNoInteractions(imagemService);
	}

	@Test
	void deveMapearLimiteDeUploadPara413() throws Exception {
		when(imagemService.armazenar(any(), eq(AUTOR_ID))).thenThrow(new ImageTooLargeException());
		MockMultipartFile arquivo = new MockMultipartFile("arquivo", "cliente.png", "image/png",
				new byte[] {1, 2, 3});

		mockMvc.perform(multipart("/api/v1/admin/imagens")
					.file(arquivo)
					.principal(authenticationDoAtor()))
				.andExpect(status().isPayloadTooLarge())
				.andExpect(jsonPath("$.code").value("IMAGE_TOO_LARGE"));
	}

	@Test
	void deveMapearTipoNaoSuportadoPara415() throws Exception {
		when(imagemService.armazenar(any(), eq(AUTOR_ID))).thenThrow(new ImageTypeUnsupportedException());
		MockMultipartFile arquivo = new MockMultipartFile("arquivo", "cliente.bin", "application/octet-stream",
				new byte[] {1, 2, 3});

		mockMvc.perform(multipart("/api/v1/admin/imagens")
					.file(arquivo)
					.principal(authenticationDoAtor()))
				.andExpect(status().isUnsupportedMediaType())
				.andExpect(jsonPath("$.code").value("IMAGE_TYPE_UNSUPPORTED"));
	}

	@Test
	void deveMapearImagemAdministrativaAusentePara404() throws Exception {
		when(imagemService.buscarAdministrativa(IMAGEM_PUBLIC_ID))
				.thenThrow(new ResourceNotFoundException("Imagem", IMAGEM_PUBLIC_ID));

		mockMvc.perform(get("/api/v1/admin/imagens/{publicId}", IMAGEM_PUBLIC_ID))
				.andExpect(status().isNotFound())
				.andExpect(jsonPath("$.code").value("RESOURCE_NOT_FOUND"));
	}

	@Test
	void deveMapearVinculoAtivoPara409() throws Exception {
		doThrow(new ImageInUseException()).when(imagemService).remover(IMAGEM_PUBLIC_ID, AUTOR_ID);

		mockMvc.perform(delete("/api/v1/admin/imagens/{publicId}", IMAGEM_PUBLIC_ID)
					.principal(authenticationDoAtor()))
				.andExpect(status().isConflict())
				.andExpect(jsonPath("$.code").value("IMAGE_IN_USE"));
	}

	private static UsernamePasswordAuthenticationToken authenticationDoAtor() {
		return new UsernamePasswordAuthenticationToken(AUTOR_PUBLIC_ID.toString(), "jwt",
				List.of(() -> "ROLE_ADMIN"));
	}
}
