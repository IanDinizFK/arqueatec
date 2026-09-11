package br.com.arqueatec.backend.security;

import br.com.arqueatec.backend.config.ContatoProperties;
import br.com.arqueatec.backend.exception.ContatoRateLimitException;
import br.com.arqueatec.backend.observability.OperationalMetrics;
import org.junit.jupiter.api.Test;
import java.time.*;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;

class ContactRateLimiterTest {
	@Test void deveBloquearASextaSolicitacaoDaOrigem(){var properties=new ContatoProperties(180,null,5,Duration.ofMinutes(15),10,100,"* * * * * *","* * * * * *",false,"noreply@arqueatec.com.br",null,null);var limiter=new ContactRateLimiter(properties,Clock.fixed(Instant.parse("2026-09-10T12:00:00Z"),ZoneOffset.UTC),mock(OperationalMetrics.class));for(int i=0;i<5;i++)limiter.consumir("192.0.2.1");assertThatThrownBy(()->limiter.consumir("192.0.2.1")).isInstanceOf(ContatoRateLimitException.class);}
}
