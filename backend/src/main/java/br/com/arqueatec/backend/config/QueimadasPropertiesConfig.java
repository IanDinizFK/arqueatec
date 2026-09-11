package br.com.arqueatec.backend.config;

import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Configuration;

/** Registra as propriedades tipadas das integrações e limites do QueimadasR. */
@Configuration
@EnableConfigurationProperties(QueimadasProperties.class)
public class QueimadasPropertiesConfig {
}
