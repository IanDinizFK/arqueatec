package br.com.arqueatec.backend.config;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;

import static org.assertj.core.api.Assertions.assertThat;

class ApiPropertiesTest {

	private final ApplicationContextRunner contextRunner = new ApplicationContextRunner()
			.withUserConfiguration(PropertiesConfig.class);

	@Test
	void deveCriarPropertiesComConfiguracaoValida() {
		contextRunner.withPropertyValues(
				"arqueatec.api.name=Arqueatec API",
				"arqueatec.api.version=v1",
				"arqueatec.api.environment=local",
				"arqueatec.api.cors-allowed-origins[0]=http://localhost:5173",
				"arqueatec.api.documentation-enabled=true")
				.run(context -> assertThat(context).hasSingleBean(ApiProperties.class));
	}

	@Test
	void deveFalharQuandoConfiguracaoObrigatoriaForInvalida() {
		contextRunner.withPropertyValues(
				"arqueatec.api.name=Arqueatec API",
				"arqueatec.api.version=latest",
				"arqueatec.api.environment=local",
				"arqueatec.api.cors-allowed-origins[0]=*",
				"arqueatec.api.documentation-enabled=true")
				.run(context -> assertThat(context).hasFailed());
	}
}
