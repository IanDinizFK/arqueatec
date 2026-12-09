package br.com.arqueatec.backend.config;

import br.com.arqueatec.backend.repository.ImagemRepository;
import br.com.arqueatec.backend.repository.ColaboradorRepository;
import br.com.arqueatec.backend.repository.NoticiaRepository;
import br.com.arqueatec.backend.repository.RefreshTokenRepository;
import br.com.arqueatec.backend.repository.UsuarioRepository;
import br.com.arqueatec.backend.repository.EmailOutboxRepository;
import br.com.arqueatec.backend.repository.SolicitacaoContatoRepository;
import br.com.arqueatec.backend.service.AuditoriaService;
import br.com.arqueatec.backend.service.NoticiaService;
import org.springframework.boot.autoconfigure.EnableAutoConfiguration;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.mail.javamail.JavaMailSender;

import static org.mockito.Mockito.mock;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Contexto base de teste para os perfis que expõem ou ocultam a documentação. */
@TestConfiguration(proxyBeanMethods = false)
@EnableAutoConfiguration(excludeName = {
		"org.springframework.boot.jdbc.autoconfigure.DataSourceAutoConfiguration",
		"org.springframework.boot.jdbc.autoconfigure.DataSourceTransactionManagerAutoConfiguration",
		"org.springframework.boot.jdbc.autoconfigure.JdbcTemplateAutoConfiguration",
		"org.springframework.boot.hibernate.autoconfigure.HibernateJpaAutoConfiguration",
		"org.springframework.boot.data.jpa.autoconfigure.DataJpaRepositoriesAutoConfiguration",
		"org.springframework.boot.liquibase.autoconfigure.LiquibaseAutoConfiguration"
})
@Import({PropertiesConfig.class, CorsConfig.class, OpenApiConfig.class})
class OpenApiProfileTestConfiguration {

	@Bean
	ColaboradorRepository colaboradorRepository() {
		return mock(ColaboradorRepository.class);
	}

	@Bean
	ImagemRepository imagemRepository() {
		return mock(ImagemRepository.class);
	}

	@Bean
	NoticiaRepository noticiaRepository() {
		return mock(NoticiaRepository.class);
	}

	@Bean
	NoticiaService noticiaService(NoticiaRepository noticiaRepository, ImagemRepository imagemRepository,
			AuditoriaService auditoriaService, java.time.Clock clock) {
		return mock(NoticiaService.class);
	}

	@Bean
	UsuarioRepository usuarioRepository() {
		return mock(UsuarioRepository.class);
	}

	@Bean
	RefreshTokenRepository refreshTokenRepository() {
		return mock(RefreshTokenRepository.class);
	}

	@Bean
	AuditoriaService auditoriaService() {
		return mock(AuditoriaService.class);
	}

	@Bean EmailOutboxRepository emailOutboxRepository() { return mock(EmailOutboxRepository.class); }
	@Bean br.com.arqueatec.backend.repository.ContatoExportacaoRepository contatoExportacaoRepository() { return mock(br.com.arqueatec.backend.repository.ContatoExportacaoRepository.class); }
	@Bean org.springframework.transaction.PlatformTransactionManager transactionManager() { return mock(org.springframework.transaction.PlatformTransactionManager.class); }
	@Bean SolicitacaoContatoRepository solicitacaoContatoRepository() { return mock(SolicitacaoContatoRepository.class); }
	@Bean JavaMailSender javaMailSender() { return mock(JavaMailSender.class); }
	@Bean br.com.arqueatec.backend.repository.AuditoriaRepository auditoriaRepository() { return mock(br.com.arqueatec.backend.repository.AuditoriaRepository.class); }
	@Bean org.springframework.jdbc.core.JdbcTemplate jdbcTemplate() { return mock(org.springframework.jdbc.core.JdbcTemplate.class); }
	@Bean br.com.arqueatec.backend.repository.queimadas.AgregadoDiarioQueimadaRepository agregadoDiarioQueimadaRepository() { return mock(br.com.arqueatec.backend.repository.queimadas.AgregadoDiarioQueimadaRepository.class); }
	@Bean br.com.arqueatec.backend.repository.queimadas.AreaMensalQueimadaRepository areaMensalQueimadaRepository() { return mock(br.com.arqueatec.backend.repository.queimadas.AreaMensalQueimadaRepository.class); }
	@Bean br.com.arqueatec.backend.repository.queimadas.FocoQueimadaRepository focoQueimadaRepository() { return mock(br.com.arqueatec.backend.repository.queimadas.FocoQueimadaRepository.class); }
	@Bean br.com.arqueatec.backend.repository.queimadas.FonteQueimadaRepository fonteQueimadaRepository() { return mock(br.com.arqueatec.backend.repository.queimadas.FonteQueimadaRepository.class); }
	@Bean br.com.arqueatec.backend.repository.queimadas.LoteQueimadaRepository loteQueimadaRepository() { return mock(br.com.arqueatec.backend.repository.queimadas.LoteQueimadaRepository.class); }
	@Bean br.com.arqueatec.backend.repository.queimadas.RetratoQueimadaRepository retratoQueimadaRepository() { return mock(br.com.arqueatec.backend.repository.queimadas.RetratoQueimadaRepository.class); }
}

@SpringBootTest(
		classes = OpenApiProfileTestConfiguration.class,
		properties = {"management.endpoint.health.validate-group-membership=false",
				"arqueatec.image-storage.root=${java.io.tmpdir}/arqueatec-images-test"})
@AutoConfigureMockMvc
@ActiveProfiles("local")
class OpenApiProfileTestLocal {

	@org.springframework.beans.factory.annotation.Autowired
	private MockMvc mockMvc;

	@org.junit.jupiter.api.Test
	void deveDisponibilizarDocumentoOpenApiEmLocal() throws Exception {
		mockMvc.perform(get("/v3/api-docs").accept("application/json"))
				.andExpect(status().isOk())
				.andExpect(content().contentTypeCompatibleWith("application/json"))
				.andExpect(jsonPath("$.info.title").value("Arqueatec API"))
				.andExpect(jsonPath("$.info.version").value("v1"));
	}
}

@SpringBootTest(
		classes = OpenApiProfileTestConfiguration.class,
		properties = {"management.endpoint.health.validate-group-membership=false",
				"arqueatec.image-storage.root=${java.io.tmpdir}/arqueatec-images-test"})
@AutoConfigureMockMvc
@ActiveProfiles("homolog")
class OpenApiProfileTestHomolog {

	@org.springframework.beans.factory.annotation.Autowired
	private MockMvc mockMvc;

	@org.junit.jupiter.api.Test
	void deveDisponibilizarDocumentoOpenApiEmHomologacao() throws Exception {
		mockMvc.perform(get("/v3/api-docs").accept("application/json"))
				.andExpect(status().isOk())
				.andExpect(content().contentTypeCompatibleWith("application/json"))
				.andExpect(jsonPath("$.info.title").value("Arqueatec API"))
				.andExpect(jsonPath("$.info.version").value("v1"));
	}
}

@SpringBootTest(
		classes = OpenApiProfileTestConfiguration.class,
		properties = {"management.endpoint.health.validate-group-membership=false",
				"arqueatec.image-storage.root=${java.io.tmpdir}/arqueatec-images-test"})
@AutoConfigureMockMvc
@ActiveProfiles("prod")
class OpenApiProfileTestProduction {

	@org.springframework.beans.factory.annotation.Autowired
	private MockMvc mockMvc;

	@org.junit.jupiter.api.Test
	void deveIndisponibilizarDocumentoOpenApiEmProducao() throws Exception {
		mockMvc.perform(get("/v3/api-docs").accept("application/json"))
				.andExpect(status().isNotFound());
	}
}
