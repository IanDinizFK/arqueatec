package br.com.arqueatec.backend.actuator;

import br.com.arqueatec.backend.config.PostgresIntegrationTest;
import com.zaxxer.hikari.HikariDataSource;
import org.junit.jupiter.api.Order;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestMethodOrder;
import org.junit.jupiter.api.MethodOrderer.OrderAnnotation;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import javax.sql.DataSource;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Verifica os grupos de health e a resposta segura quando a dependência de banco falha. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@TestMethodOrder(OrderAnnotation.class)
class HealthEndpointIT extends PostgresIntegrationTest {

	@Autowired
	private MockMvc mockMvc;

	@Autowired
	private DataSource dataSource;

	@Test
	@Order(1)
	void deveIndicarLivenessDaAplicacao() throws Exception {
		mockMvc.perform(get("/actuator/health/liveness"))
				.andExpect(status().isOk())
				.andExpect(content().contentTypeCompatibleWith("application/vnd.spring-boot.actuator.v3+json"))
				.andExpect(jsonPath("$.status").value("UP"));
	}

	@Test
	@Order(2)
	void deveIndicarReadinessComPostgresSemDetalhesDeConexao() throws Exception {
		mockMvc.perform(get("/actuator/health/readiness"))
				.andExpect(status().isOk())
				// Sem coleta de queimadas publicada no banco de teste: SEM_DADOS não derruba a readiness.
				.andExpect(jsonPath("$.status").value(org.hamcrest.Matchers.oneOf("UP", "SEM_DADOS")))
				.andExpect(jsonPath("$.components.db.status").value("UP"))
				.andExpect(jsonPath("$.components.imageStorage.status").value("UP"))
				.andExpect(jsonPath("$.components.db.details").doesNotExist())
				.andExpect(jsonPath("$.components.db.details.url").doesNotExist());
	}

	@Test
	@Order(3)
	void deveIndicarReadinessIndisponivelQuandoPoolForEncerrado() throws Exception {
		if (dataSource instanceof HikariDataSource hikariDataSource) {
			hikariDataSource.close();
		}

		mockMvc.perform(get("/actuator/health/readiness"))
				.andExpect(status().isServiceUnavailable())
				.andExpect(jsonPath("$.status").value("DOWN"));
	}
}
