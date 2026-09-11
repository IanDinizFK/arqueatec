package br.com.arqueatec.backend.config;

import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Configuration;

/** Registra exclusivamente as propriedades do módulo de auditoria. */
@Configuration
@EnableConfigurationProperties(AuditoriaProperties.class)
public class AuditoriaConfig {
}
