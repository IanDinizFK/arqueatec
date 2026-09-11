package br.com.arqueatec.backend.web.handler;

import br.com.arqueatec.backend.config.ApiProperties;
import br.com.arqueatec.backend.exception.NoticiaEstadoInvalidoException;
import br.com.arqueatec.backend.exception.NoticiaImagemInvalidaException;
import br.com.arqueatec.backend.exception.NoticiaImagemConflitoException;
import br.com.arqueatec.backend.exception.NoticiaPaginacaoInvalidaException;
import br.com.arqueatec.backend.exception.NoticiaSlugConflictException;
import br.com.arqueatec.backend.exception.NoticiaVersionConflictException;
import br.com.arqueatec.backend.observability.CorrelationContext;
import br.com.arqueatec.backend.observability.CorrelationIdFilter;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = NoticiaExceptionHandlerTest.ErrorController.class)
@Import({GlobalExceptionHandler.class, CorrelationIdFilter.class, CorrelationContext.class,
		NoticiaExceptionHandlerTest.ErrorController.class, NoticiaExceptionHandlerTest.PropertiesTestConfig.class})
class NoticiaExceptionHandlerTest {

	@org.springframework.beans.factory.annotation.Autowired
	private org.springframework.test.web.servlet.MockMvc mockMvc;

	@Test
	void deveMapearConflitosDeSlugEVersaoPara409SemConteudoEditorial() throws Exception {
		mockMvc.perform(get("/test/noticia-slug"))
				.andExpect(status().isConflict())
				.andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
				.andExpect(jsonPath("$.code").value("NOTICIA_SLUG_CONFLICT"))
				.andExpect(jsonPath("$.message").value("Já existe uma notícia ativa com este slug."));
		mockMvc.perform(get("/test/noticia-versao"))
				.andExpect(status().isConflict())
				.andExpect(jsonPath("$.code").value("NOTICIA_VERSION_CONFLICT"))
				.andExpect(jsonPath("$.message").value(
						"A notícia foi alterada por outra operação. Recarregue e tente novamente."));
		mockMvc.perform(get("/test/noticia-imagem-conflito"))
				.andExpect(status().isConflict())
				.andExpect(jsonPath("$.code").value("NOTICIA_IMAGE_CONFLICT"));
	}

	@Test
	void deveMapearEstadoImagemEPaginacaoPara400SemDetalhesDeConteudo() throws Exception {
		mockMvc.perform(get("/test/noticia-estado"))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.code").value("NOTICIA_STATE_INVALID"));
		mockMvc.perform(get("/test/noticia-imagem"))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.code").value("NOTICIA_IMAGE_INVALID"));
		mockMvc.perform(get("/test/noticia-paginacao"))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.code").value("NOTICIA_PAGINATION_INVALID"));
	}

	@RestController
	static class ErrorController {
		@GetMapping("/test/noticia-slug")
		void slug() { throw new NoticiaSlugConflictException(); }

		@GetMapping("/test/noticia-versao")
		void versao() { throw new NoticiaVersionConflictException(); }

		@GetMapping("/test/noticia-estado")
		void estado() { throw new NoticiaEstadoInvalidoException(); }

		@GetMapping("/test/noticia-imagem")
		void imagem() { throw new NoticiaImagemInvalidaException(); }

		@GetMapping("/test/noticia-imagem-conflito")
		void imagemConflito() { throw new NoticiaImagemConflitoException(); }

		@GetMapping("/test/noticia-paginacao")
		void paginacao() { throw new NoticiaPaginacaoInvalidaException(); }
	}

	@TestConfiguration(proxyBeanMethods = false)
	static class PropertiesTestConfig {
		@Bean
		ApiProperties apiProperties() {
			return new ApiProperties("Arqueatec API", "v1", "local",
					java.util.List.of("http://localhost:5173"), true);
		}
	}
}
