package br.com.arqueatec.backend.config;

import jakarta.validation.constraints.NotBlank;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

import java.time.Period;

/** Política fixa da primeira versão para retenção da auditoria. */
@Validated
@ConfigurationProperties(prefix = "arqueatec.audit")
public record AuditoriaProperties(Period retention, int batchSize, @NotBlank String retentionCron) {
	public AuditoriaProperties {
		if (!Period.ofMonths(12).equals(retention)) throw new IllegalArgumentException("retention deve ser P12M");
		if (batchSize != 500) throw new IllegalArgumentException("batch-size deve ser 500");
	}
}
