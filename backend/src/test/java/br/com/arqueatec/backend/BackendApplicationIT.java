package br.com.arqueatec.backend;

import br.com.arqueatec.backend.config.ApiProperties;
import br.com.arqueatec.backend.config.PostgresIntegrationTest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

import static org.assertj.core.api.Assertions.assertThat;

/** Smoke test do composition root com configuração real de banco e Liquibase. */
@SpringBootTest
@ActiveProfiles("test")
class BackendApplicationIT extends PostgresIntegrationTest {

	@Autowired
	private ApiProperties apiProperties;

	@Autowired
	private BackendApplication application;

	@Test
	void deveInicializarContextoComPropertiesECompositionRoot() {
		assertThat(application).isNotNull();
		assertThat(apiProperties.name()).isEqualTo("Arqueatec API");
		assertThat(apiProperties.version()).isEqualTo("v1");
	}
}
