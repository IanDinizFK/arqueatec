package br.com.arqueatec.backend.config;

import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Configuration;

@Configuration
@EnableConfigurationProperties(ContatoProperties.class)
public class ContatoPropertiesConfig {
}
