package br.com.arqueatec.backend.service.queimadas;

import br.com.arqueatec.backend.config.QueimadasProperties;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.util.unit.DataSize;

import java.time.Duration;
import java.time.LocalDate;
import java.time.Period;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ColetaQueimadasJobTest {

	@Mock
	private ColetaInpeService coletaInpeService;

	private QueimadasProperties properties;
	private ColetaQueimadasJob job;

	@BeforeEach
	void setUp() {
		properties = new QueimadasProperties(
				new QueimadasProperties.FonteProperties("https://dataserver-coids.inpe.br", List.of("dataserver-coids.inpe.br")),
				new QueimadasProperties.FonteProperties("https://api.mapbiomas.org", List.of("api.mapbiomas.org")),
				new QueimadasProperties.SchedulerProperties("0 30 10 * * *", "America/Sao_Paulo"),
				new QueimadasProperties.HttpProperties(Duration.ofSeconds(10), Duration.ofSeconds(60), 3, Duration.ofMillis(10)),
				new QueimadasProperties.RetentionProperties(Period.ofMonths(24), 500),
				new QueimadasProperties.CacheProperties(Duration.ofHours(24), 10_000_000L),
				new QueimadasProperties.LimitsProperties(2000, DataSize.ofMegabytes(1), DataSize.ofKilobytes(256), 14),
				new QueimadasProperties.RateLimitProperties(120, Duration.ofMinutes(1), false)
		);
		job = new ColetaQueimadasJob(coletaInpeService, properties);
	}

	@Test
	void deveExecutarJobDiarioComSucesso() {
		LocalDate data = LocalDate.of(2026, 8, 1);
		when(coletaInpeService.executarColetaDiaria())
				.thenReturn(ResultadoColetaQueimada.sucesso(1L, "INPE", data, 10, 10, 0));

		job.executar();

		verify(coletaInpeService).executarColetaDiaria();
		assertThat(job.isExecutando()).isFalse();
	}

	@Test
	void deveImpedirExecucaoSimultaneaConcorrente() throws InterruptedException {
		CountDownLatch latchInicio = new CountDownLatch(1);
		CountDownLatch latchFim = new CountDownLatch(1);
		AtomicInteger chamadasReais = new AtomicInteger(0);

		doAnswer(inv -> {
			chamadasReais.incrementAndGet();
			latchInicio.countDown();
			latchFim.await(2, TimeUnit.SECONDS);
			return ResultadoColetaQueimada.sucesso(1L, "INPE", LocalDate.now(), 5, 5, 0);
		}).when(coletaInpeService).executarColetaDiaria();

		ExecutorService executor = Executors.newSingleThreadExecutor();
		executor.submit(() -> job.executar());

		// Aguarda a primeira thread entrar no job
		assertThat(latchInicio.await(2, TimeUnit.SECONDS)).isTrue();
		assertThat(job.isExecutando()).isTrue();

		// Segunda execução concorrente deve ser ignorada pelo lock local
		job.executar();

		latchFim.countDown();
		executor.shutdown();
		assertThat(executor.awaitTermination(2, TimeUnit.SECONDS)).isTrue();

		// Apenas 1 chamada real deve ter acontecido
		assertThat(chamadasReais.get()).isEqualTo(1);
		assertThat(job.isExecutando()).isFalse();
	}
}
