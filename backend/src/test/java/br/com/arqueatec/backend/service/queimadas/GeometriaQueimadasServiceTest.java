package br.com.arqueatec.backend.service.queimadas;

import br.com.arqueatec.backend.config.QueimadasProperties;
import br.com.arqueatec.backend.exception.QueimadasTileNotFoundException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.util.unit.DataSize;

import java.time.Duration;
import java.time.Period;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class GeometriaQueimadasServiceTest {

	private QueimadasProperties properties;
	private GeometriaQueimadasService service;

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
		service = new GeometriaQueimadasService(properties);
	}

	@Test
	void deveObterTileExistenteComSucessoEEtagValida() {
		GeometriaQueimadasService.TileMvt tile = service.obterTile(0, 0, 0);

		assertThat(tile.conteudo()).isNotEmpty();
		assertThat(tile.contentType()).isEqualTo("application/vnd.mapbox-vector-tile");
		assertThat(tile.etag()).startsWith("\"").endsWith("\"");
		assertThat(tile.conteudo().length).isLessThanOrEqualTo(262144);
	}

	@Test
	void deveLancarQueimadasTileNotFoundParaTileInexistente() {
		assertThatThrownBy(() -> service.obterTile(1, 1, 1))
				.isInstanceOf(QueimadasTileNotFoundException.class);
	}

	@Test
	void deveRejeitarIndicesForaDaGradeWebMercator() {
		// zoom inválido
		assertThatThrownBy(() -> service.obterTile(-1, 0, 0))
				.isInstanceOf(IllegalArgumentException.class);
		assertThatThrownBy(() -> service.obterTile(15, 0, 0))
				.isInstanceOf(IllegalArgumentException.class);

		// x fora de 2^z
		assertThatThrownBy(() -> service.obterTile(0, 1, 0))
				.isInstanceOf(IllegalArgumentException.class);
		assertThatThrownBy(() -> service.obterTile(2, 4, 0))
				.isInstanceOf(IllegalArgumentException.class);

		// y negativo
		assertThatThrownBy(() -> service.obterTile(1, 0, -1))
				.isInstanceOf(IllegalArgumentException.class);
	}
}
