package br.com.arqueatec.backend.service.seed;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;

/** Liga ou desliga o seed idempotente das notícias aprovadas (spec 017, AC-017-006). */
@ConfigurationProperties(prefix = "arqueatec.seed.noticias")
public record SeedNoticiasProperties(@DefaultValue("true") boolean enabled) {
}
