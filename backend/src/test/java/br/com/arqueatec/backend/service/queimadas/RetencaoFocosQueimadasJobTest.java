package br.com.arqueatec.backend.service.queimadas;

import br.com.arqueatec.backend.config.QueimadasProperties;
import br.com.arqueatec.backend.repository.queimadas.FocoQueimadaRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.util.unit.DataSize;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.Period;
import java.time.ZoneOffset;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class RetencaoFocosQueimadasJobTest {

	@Mock
	private FocoQueimadaRepository focoRepository;

	private QueimadasProperties properties;
	private RetencaoFocosQueimadasJob job;

	@BeforeEach
	void setUp() {
		properties = new QueimadasProperties(
				new QueimadasProperties.FonteProperties("https://dataserver-coids.inpe.br", List.of("dataserver-coids.inpe.br")),
				new QueimadasProperties.FonteProperties("https://plataforma.monitorfogo.mapbiomas.org/api", List.of("plataforma.monitorfogo.mapbiomas.org")),
				new QueimadasProperties.SchedulerProperties("0 30 10 * * *", "America/Sao_Paulo"),
				new QueimadasProperties.HttpProperties(Duration.ofSeconds(10), Duration.ofSeconds(60), 2, Duration.ofMillis(10)),
				new QueimadasProperties.RetentionProperties(Period.ofMonths(24), 500),
				new QueimadasProperties.CacheProperties(Duration.ofHours(24), 10_000_000L),
				new QueimadasProperties.LimitsProperties(2000, DataSize.ofMegabytes(1), DataSize.ofKilobytes(256), 14),
				new QueimadasProperties.RateLimitProperties(120, Duration.ofMinutes(1), false)
		);
		job = new RetencaoFocosQueimadasJob(focoRepository, properties);
	}

	@Test
	void deveCalcularLimiteRetencaoDePeloMenos24Meses() {
		Instant limite = job.calcularLimiteRetencao();
		LocalDate hoje = LocalDate.now(ZoneOffset.UTC);
		LocalDate limiteEsperado = hoje.minusMonths(24);

		assertThat(limite).isEqualTo(limiteEsperado.atStartOfDay(ZoneOffset.UTC).toInstant());
	}

	@Test
	void deveExecutarRetencaoChamandoExclusaoNoRepositorio() {
		when(focoRepository.excluirFocosAnterioresA(any(Instant.class))).thenReturn(150);

		int excluidos = job.executarRetencao();

		assertThat(excluidos).isEqualTo(150);
		verify(focoRepository).excluirFocosAnterioresA(any(Instant.class));
	}
}
