package br.com.arqueatec.backend.config;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Pattern;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

import java.util.List;

/** Configurações públicas e não sensíveis que compõem o contrato da API. */
@Validated
@ConfigurationProperties(prefix = "arqueatec.api")
public record ApiProperties(
		@NotBlank String name,
		@NotBlank @Pattern(regexp = "v[0-9]+") String version,
		@NotBlank @Pattern(regexp = "local|homolog|prod") String environment,
		@NotEmpty List<@NotBlank @Pattern(regexp = "https?://[^*\\s]+") String> corsAllowedOrigins,
		boolean documentationEnabled) {

	public ApiProperties {
		corsAllowedOrigins = corsAllowedOrigins == null ? List.of() : List.copyOf(corsAllowedOrigins);
	}
}
