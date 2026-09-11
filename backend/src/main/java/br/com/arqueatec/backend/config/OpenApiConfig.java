package br.com.arqueatec.backend.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/** Metadados do contrato OpenAPI, carregados apenas onde a documentação está habilitada. */
@Configuration
@ConditionalOnProperty(prefix = "springdoc.api-docs", name = "enabled", havingValue = "true")
public class OpenApiConfig {

	@Bean
	public OpenAPI arqueatecOpenApi(ApiProperties apiProperties) {
		return new OpenAPI()
				.info(new Info()
						.title(apiProperties.name())
						.version(apiProperties.version())
						.description("Contrato HTTP da API institucional Arqueatec."))
				.components(new Components().addSecuritySchemes("bearerAuth",
						new SecurityScheme()
							.type(SecurityScheme.Type.HTTP)
							.scheme("bearer")
							.bearerFormat("JWT")));
	}
}
