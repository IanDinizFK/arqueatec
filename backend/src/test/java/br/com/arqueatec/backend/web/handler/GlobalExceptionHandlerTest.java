package br.com.arqueatec.backend.web.handler;

import br.com.arqueatec.backend.exception.ConflictException;
import br.com.arqueatec.backend.exception.ImageCorruptedException;
import br.com.arqueatec.backend.exception.ImageDimensionsExceededException;
import br.com.arqueatec.backend.exception.ImageInUseException;
import br.com.arqueatec.backend.exception.ImageTooLargeException;
import br.com.arqueatec.backend.exception.ImageTypeUnsupportedException;
import br.com.arqueatec.backend.exception.ResourceNotFoundException;
import br.com.arqueatec.backend.config.ApiProperties;
import br.com.arqueatec.backend.observability.CorrelationIdFilter;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.junit.jupiter.api.Test;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.RequestBody;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = GlobalExceptionHandlerTest.ErrorController.class)
@Import({GlobalExceptionHandler.class, CorrelationIdFilter.class, br.com.arqueatec.backend.observability.CorrelationContext.class, GlobalExceptionHandlerTest.ErrorController.class,
		GlobalExceptionHandlerTest.PropertiesTestConfig.class})
class GlobalExceptionHandlerTest {

	private static final String CORRELATION_ID = "4f7c0d1a-7d0c-4e6f-8b32-8aa3bfef1b33";

	@org.springframework.beans.factory.annotation.Autowired
	private org.springframework.test.web.servlet.MockMvc mockMvc;

	@Test
	void deveRetornar400ComErrosDeCampo() throws Exception {
		mockMvc.perform(post("/test/validation")
					.header(CorrelationIdFilter.HEADER_NAME, CORRELATION_ID)
					.contentType(MediaType.APPLICATION_JSON)
					.content("{\"name\":\"\"}"))
				.andExpect(status().isBadRequest())
				.andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
				.andExpect(jsonPath("$.type").value("urn:arqueatec:problem:validation_error"))
				.andExpect(jsonPath("$.status").value(400))
				.andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
				.andExpect(jsonPath("$.path").value("/test/validation"))
				.andExpect(jsonPath("$.correlationId").value(CORRELATION_ID))
				.andExpect(jsonPath("$.fieldErrors[0].field").value("name"));
	}

	@Test
	void deveRetornar404ComContratoPadronizado() throws Exception {
		mockMvc.perform(get("/test/not-found").header(CorrelationIdFilter.HEADER_NAME, CORRELATION_ID))
				.andExpect(status().isNotFound())
				.andExpect(jsonPath("$.code").value("RESOURCE_NOT_FOUND"))
				.andExpect(jsonPath("$.message").value("Recurso não encontrado."))
				.andExpect(jsonPath("$.timestamp").exists())
				.andExpect(jsonPath("$.path").value("/test/not-found"));
	}

	@Test
	void deveRetornar409ParaConflito() throws Exception {
		mockMvc.perform(get("/test/conflict"))
				.andExpect(status().isConflict())
				.andExpect(jsonPath("$.code").value("CONFLICT"));
	}

	@Test
	void deveMapearErrosDeImagemSemDetalhesInternos() throws Exception {
		mockMvc.perform(get("/test/image-too-large"))
				.andExpect(status().isPayloadTooLarge())
				.andExpect(jsonPath("$.code").value("IMAGE_TOO_LARGE"))
				.andExpect(jsonPath("$.message").value("A imagem excede o limite permitido."));
		mockMvc.perform(get("/test/image-type"))
				.andExpect(status().isUnsupportedMediaType())
				.andExpect(jsonPath("$.code").value("IMAGE_TYPE_UNSUPPORTED"));
		mockMvc.perform(get("/test/image-corrupted"))
				.andExpect(status().isUnsupportedMediaType())
				.andExpect(jsonPath("$.code").value("IMAGE_CORRUPTED"))
				.andExpect(jsonPath("$.message").value("O arquivo de imagem está corrompido ou é inválido."));
		mockMvc.perform(get("/test/image-dimensions"))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.code").value("IMAGE_DIMENSIONS_EXCEEDED"));
		mockMvc.perform(get("/test/image-in-use"))
				.andExpect(status().isConflict())
				.andExpect(jsonPath("$.code").value("IMAGE_IN_USE"));
	}

	@Test
	void deveOcultarDetalhesDeErroInesperado() throws Exception {
		mockMvc.perform(get("/test/unexpected"))
				.andExpect(status().isInternalServerError())
				.andExpect(jsonPath("$.code").value("INTERNAL_ERROR"))
				.andExpect(jsonPath("$.message").value("Ocorreu um erro interno."))
				.andExpect(jsonPath("$.trace").doesNotExist())
				.andExpect(jsonPath("$.exception").doesNotExist());
	}

	@RestController
	public static class ErrorController {

		@PostMapping("/test/validation")
		void validation(@Valid @RequestBody ValidationRequest request) {
		}

		@GetMapping("/test/not-found")
		void notFound() {
			throw new ResourceNotFoundException("Recurso não encontrado.");
		}

		@GetMapping("/test/conflict")
		void conflict() {
			throw new ConflictException("Conflito de teste.");
		}

		@GetMapping("/test/image-too-large")
		void imageTooLarge() {
			throw new ImageTooLargeException();
		}

		@GetMapping("/test/image-type")
		void imageType() {
			throw new ImageTypeUnsupportedException();
		}

		@GetMapping("/test/image-corrupted")
		void imageCorrupted() {
			throw new ImageCorruptedException(new IllegalStateException("path interno"));
		}

		@GetMapping("/test/image-dimensions")
		void imageDimensions() {
			throw new ImageDimensionsExceededException();
		}

		@GetMapping("/test/image-in-use")
		void imageInUse() {
			throw new ImageInUseException();
		}

		@GetMapping("/test/unexpected")
		void unexpected() {
			throw new IllegalStateException("detalhe interno não deve sair");
		}
	}

	record ValidationRequest(@NotBlank String name) {
	}

	@TestConfiguration(proxyBeanMethods = false)
	static class PropertiesTestConfig {
		@Bean
		ApiProperties apiProperties() {
			return new ApiProperties("Arqueatec API", "v1", "local", java.util.List.of("http://localhost:5173"), true);
		}
	}
}
