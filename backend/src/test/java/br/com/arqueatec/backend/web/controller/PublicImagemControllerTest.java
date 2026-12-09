package br.com.arqueatec.backend.web.controller;

import br.com.arqueatec.backend.domain.imagem.Imagem;
import br.com.arqueatec.backend.config.PropertiesConfig;
import br.com.arqueatec.backend.exception.ResourceNotFoundException;
import br.com.arqueatec.backend.observability.CorrelationContext;
import br.com.arqueatec.backend.service.ImagemService;
import br.com.arqueatec.backend.web.handler.GlobalExceptionHandler;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = PublicImagemController.class)
@AutoConfigureMockMvc(addFilters = false)
@Import({GlobalExceptionHandler.class, PropertiesConfig.class, CorrelationContext.class})
class PublicImagemControllerTest {

	@Autowired
	private MockMvc mockMvc;

	@MockitoBean
	private ImagemService imagemService;

	@Test
	void deveEntregarImagemAtivaComHeadersDeCacheETipoSeguro() throws Exception {
		UUID publicId = UUID.randomUUID();
		String sha256 = "b".repeat(64);
		Imagem imagem = Imagem.criar(publicId, publicId + ".png", "image/png", 4, 2, 2, sha256, 17L);
		byte[] bytes = new byte[] {1, 2, 3, 4};
		TrackingInputStream stream = new TrackingInputStream(bytes);
		when(imagemService.abrirConteudoPublico(publicId))
				.thenReturn(new ImagemService.ImagemConteudo(imagem, stream));

		mockMvc.perform(get("/api/v1/public/imagens/{publicId}", publicId))
				.andExpect(status().isOk())
				.andExpect(content().contentType("image/png"))
				.andExpect(content().bytes(bytes))
				.andExpect(header().string("Content-Length", "4"))
				.andExpect(header().string("ETag", "\"" + sha256 + "\""))
				.andExpect(header().string("Cache-Control",
						org.hamcrest.Matchers.allOf(org.hamcrest.Matchers.containsString("public"),
								org.hamcrest.Matchers.containsString("immutable"))))
				.andExpect(header().string("X-Content-Type-Options", "nosniff"))
				.andExpect(header().string("Content-Security-Policy", org.hamcrest.Matchers.containsString("sandbox")))
				.andExpect(header().string("Content-Security-Policy", org.hamcrest.Matchers.containsString("default-src 'none'")))
				.andExpect(header().string("Cross-Origin-Resource-Policy", "same-site"))
				.andExpect(header().string("Content-Disposition", org.hamcrest.Matchers.startsWith("inline; filename=")));

		assertThat(stream.isClosed()).isTrue();
	}

	@Test
	void deveRetornar404QuandoImagemNaoEstaAtivaOuArquivoNaoExiste() throws Exception {
		UUID publicId = UUID.randomUUID();
		when(imagemService.abrirConteudoPublico(publicId))
				.thenThrow(new ResourceNotFoundException("Imagem", publicId));

		mockMvc.perform(get("/api/v1/public/imagens/{publicId}", publicId))
				.andExpect(status().isNotFound())
				.andExpect(jsonPath("$.code").value("RESOURCE_NOT_FOUND"))
				.andExpect(jsonPath("$.message").value("Recurso Imagem não encontrado."));
	}

	private static final class TrackingInputStream extends ByteArrayInputStream {
		private boolean closed;

		private TrackingInputStream(byte[] bytes) {
			super(bytes);
		}

		@Override
		public void close() throws IOException {
			closed = true;
			super.close();
		}

		private boolean isClosed() {
			return closed;
		}
	}
}
