package br.com.arqueatec.backend.config;

import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.annotation.DirtiesContext;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

/** Infraestrutura compartilhada dos testes que precisam de PostgreSQL real. */
@Testcontainers(disabledWithoutDocker = true)
@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_CLASS)
public abstract class PostgresIntegrationTest {

	@Container
	protected static final PostgreSQLContainer<?> POSTGRES = new PostgreSQLContainer<>("postgres:15-alpine")
			.withDatabaseName("arqueatec_test")
			.withUsername("arqueatec_test")
			.withPassword("arqueatec_test");

	@DynamicPropertySource
	public static void registerDatabaseProperties(DynamicPropertyRegistry registry) {
		registry.add("ARQUEATEC_DB_URL", POSTGRES::getJdbcUrl);
		registry.add("ARQUEATEC_DB_USERNAME", POSTGRES::getUsername);
		registry.add("ARQUEATEC_DB_PASSWORD", POSTGRES::getPassword);
	}
}
