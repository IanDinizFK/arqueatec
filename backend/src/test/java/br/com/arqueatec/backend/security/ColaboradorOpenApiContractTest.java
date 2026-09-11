package br.com.arqueatec.backend.security;

import br.com.arqueatec.backend.config.CorsConfig;
import br.com.arqueatec.backend.config.OpenApiConfig;
import br.com.arqueatec.backend.config.PropertiesConfig;
import br.com.arqueatec.backend.repository.UsuarioRepository;
import br.com.arqueatec.backend.service.ColaboradorPagePolicy;
import br.com.arqueatec.backend.service.ColaboradorService;
import br.com.arqueatec.backend.web.controller.AdminColaboradorController;
import br.com.arqueatec.backend.web.controller.PublicColaboradorController;
import br.com.arqueatec.backend.web.dto.colaborador.ColaboradorMapper;
import br.com.arqueatec.backend.web.handler.GlobalExceptionHandler;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.autoconfigure.EnableAutoConfiguration;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.Mockito.mock;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Verifica que as rotas de colaboradores integram o contrato OpenAPI e o esquema Bearer. */
@SpringBootTest(classes = ColaboradorOpenApiContractTest.ContractConfiguration.class,
		properties = {"springdoc.api-docs.enabled=true", "springdoc.swagger-ui.enabled=false",
				"management.endpoint.health.validate-group-membership=false",
				"arqueatec.image-storage.root=${java.io.tmpdir}/arqueatec-images-test"})
@AutoConfigureMockMvc(addFilters = false)
@ActiveProfiles("local")
class ColaboradorOpenApiContractTest {

	@Autowired
	private MockMvc mockMvc;

	@Test
	void deveDocumentarRotasPublicasAdministrativasESeguranca() throws Exception {
		mockMvc.perform(get("/v3/api-docs").accept("application/json"))
				.andExpect(status().isOk())
				.andExpect(content().contentTypeCompatibleWith("application/json"))
				.andExpect(jsonPath("$.paths['/api/v1/public/colaboradores'].get").exists())
				.andExpect(jsonPath("$.paths['/api/v1/public/colaboradores/{slug}'].get").exists())
				.andExpect(jsonPath("$.paths['/api/v1/public/colaboradores'].get.security").doesNotExist())
				.andExpect(jsonPath("$.paths['/api/v1/admin/colaboradores'].get").exists())
				.andExpect(jsonPath("$.paths['/api/v1/admin/colaboradores'].post").exists())
				.andExpect(jsonPath("$.paths['/api/v1/admin/colaboradores/{publicId}'].get").exists())
				.andExpect(jsonPath("$.paths['/api/v1/admin/colaboradores/{publicId}'].put").exists())
				.andExpect(jsonPath("$.paths['/api/v1/admin/colaboradores/{publicId}/estado'].patch").exists())
				.andExpect(jsonPath("$.paths['/api/v1/admin/colaboradores/{publicId}'].delete").exists())
				.andExpect(jsonPath("$.paths['/api/v1/admin/colaboradores'].post.security[0].bearerAuth").exists())
				.andExpect(jsonPath("$.paths['/api/v1/admin/colaboradores/{publicId}'].delete.security[0].bearerAuth").exists())
				.andExpect(jsonPath("$.components.securitySchemes.bearerAuth.type").value("http"))
				.andExpect(jsonPath("$.components.securitySchemes.bearerAuth.scheme").value("bearer"))
				.andExpect(jsonPath("$.components.securitySchemes.bearerAuth.bearerFormat").value("JWT"));
	}

	@Configuration(proxyBeanMethods = false)
	@EnableAutoConfiguration(excludeName = {
			"org.springframework.boot.jdbc.autoconfigure.DataSourceAutoConfiguration",
			"org.springframework.boot.jdbc.autoconfigure.DataSourceTransactionManagerAutoConfiguration",
			"org.springframework.boot.jdbc.autoconfigure.JdbcTemplateAutoConfiguration",
			"org.springframework.boot.hibernate.autoconfigure.HibernateJpaAutoConfiguration",
			"org.springframework.boot.data.jpa.autoconfigure.DataJpaRepositoriesAutoConfiguration",
			"org.springframework.boot.liquibase.autoconfigure.LiquibaseAutoConfiguration"
	})
	@Import({PropertiesConfig.class, CorsConfig.class, OpenApiConfig.class, GlobalExceptionHandler.class})
	static class ContractConfiguration {

		@Bean
		ColaboradorService colaboradorService() {
			return mock(ColaboradorService.class);
		}

		@Bean
		ColaboradorMapper colaboradorMapper() {
			return mock(ColaboradorMapper.class);
		}

		@Bean
		ColaboradorPagePolicy colaboradorPagePolicy() {
			return mock(ColaboradorPagePolicy.class);
		}

		@Bean
		UsuarioRepository usuarioRepository() {
			return mock(UsuarioRepository.class);
		}

		@Bean
		PublicColaboradorController publicColaboradorController(ColaboradorService service,
				ColaboradorMapper mapper, ColaboradorPagePolicy pagePolicy) {
			return new PublicColaboradorController(service, mapper, pagePolicy);
		}

		@Bean
		AdminColaboradorController adminColaboradorController(ColaboradorService service,
				ColaboradorMapper mapper, ColaboradorPagePolicy pagePolicy, UsuarioRepository usuarios) {
			return new AdminColaboradorController(service, mapper, pagePolicy, usuarios);
		}
	}
}
