package br.com.arqueatec.backend.config;

import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Configuration;

/** Registra propriedades tipadas da aplicação no contexto Spring. */
@Configuration
@EnableConfigurationProperties({ApiProperties.class, QueimadasProperties.class,
		br.com.arqueatec.backend.security.RefreshCookieProperties.class})
public class PropertiesConfig {
}
