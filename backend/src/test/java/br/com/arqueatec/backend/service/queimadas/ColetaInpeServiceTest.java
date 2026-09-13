package br.com.arqueatec.backend.service.queimadas;

import br.com.arqueatec.backend.config.QueimadasProperties;
import br.com.arqueatec.backend.domain.queimadas.FonteQueimada;
import br.com.arqueatec.backend.domain.queimadas.StatusLoteQueimada;
import br.com.arqueatec.backend.integration.queimadas.inpe.InpeCsvParser;
import br.com.arqueatec.backend.integration.queimadas.inpe.InpeQueimadasClient;
import br.com.arqueatec.backend.integration.queimadas.inpe.InpeTimeoutException;
import br.com.arqueatec.backend.repository.queimadas.FonteQueimadaRepository;
import io.micrometer.core.instrument.MeterRegistry;
import io.micrometer.core.instrument.simple.SimpleMeterRegistry;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.cache.Cache;
import org.springframework.cache.CacheManager;
import org.springframework.util.unit.DataSize;

import java.time.Duration;
import java.time.LocalDate;
import java.time.Period;
import java.time.YearMonth;
import java.nio.file.Path;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ColetaInpeServiceTest {

	@Mock
	private InpeQueimadasClient client;

	@Mock
	private PublicacaoLoteQueimadaService publicacaoService;

	@Mock
	private FonteQueimadaRepository fonteRepository;

	@Mock
	private CacheManager cacheManager;

	@Mock
	private Cache cache;

	private MeterRegistry meterRegistry;
	private QueimadasProperties properties;
	private FonteQueimada fonte;
	private ColetaInpeService service;

	@BeforeEach
	void setUp() {
		meterRegistry = new SimpleMeterRegistry();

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

		fonte = FonteQueimada.criar("INPE", "Programa Queimadas", "https://dataserver-coids.inpe.br", "Public", "v1");

		ObjectProvider<CacheManager> cacheProvider = mock(ObjectProvider.class);
		when(cacheProvider.getIfAvailable()).thenReturn(cacheManager);

		ObjectProvider<MeterRegistry> meterProvider = mock(ObjectProvider.class);
		when(meterProvider.getIfAvailable()).thenReturn(meterRegistry);

		service = new ColetaInpeService(client, publicacaoService, fonteRepository, properties, cacheProvider, meterProvider);
	}

	@Test
	void deveExecutarColetaComSucessoEInvalidarCaches() {
		LocalDate data = LocalDate.of(2026, 8, 1);
		when(fonteRepository.findByCodigo("INPE")).thenReturn(Optional.of(fonte));

		InpeCsvParser.ResultadoParse resultadoParse = new InpeCsvParser.ResultadoParse(List.of(), "hash123", 10);
		when(client.baixarEProcessar(data)).thenReturn(resultadoParse);

		ResultadoColetaQueimada resultadoPub = ResultadoColetaQueimada.sucesso(1L, "INPE", data, 10, 10, 0);
		when(publicacaoService.publicarLoteFocos(eq(fonte), eq(data), eq("csv-v1"), eq("hash123"), any(), any(), any()))
				.thenReturn(resultadoPub);

		when(cacheManager.getCache(any())).thenReturn(cache);

		ResultadoColetaQueimada resultado = service.executarColeta(data);

		assertThat(resultado.status()).isEqualTo(StatusLoteQueimada.PUBLICADO);
		assertThat(resultado.publicado()).isTrue();

		verify(cacheManager, times(3)).getCache(any());
		verify(cache, times(3)).clear();

		double count = meterRegistry.get("arqueatec.queimadas.coletas")
				.tag("fonte", "INPE")
				.tag("resultado", "sucesso")
				.counter()
				.count();
		assertThat(count).isEqualTo(1.0);
	}

	@Test
	void deveTentarNovamenteAposTimeoutESucessoNaSegundaTentativa() {
		LocalDate data = LocalDate.of(2026, 8, 1);
		when(fonteRepository.findByCodigo("INPE")).thenReturn(Optional.of(fonte));

		InpeCsvParser.ResultadoParse resultadoParse = new InpeCsvParser.ResultadoParse(List.of(), "hash123", 5);
		when(client.baixarEProcessar(data))
				.thenThrow(new InpeTimeoutException("Timeout tentativa 1"))
				.thenReturn(resultadoParse);

		ResultadoColetaQueimada resultadoPub = ResultadoColetaQueimada.sucesso(1L, "INPE", data, 5, 5, 0);
		when(publicacaoService.publicarLoteFocos(eq(fonte), eq(data), eq("csv-v1"), eq("hash123"), any(), any(), any()))
				.thenReturn(resultadoPub);

		ResultadoColetaQueimada resultado = service.executarColeta(data);

		assertThat(resultado.publicado()).isTrue();
		verify(client, times(2)).baixarEProcessar(data);
		verify(publicacaoService, never()).registrarFalhaColeta(any(), any(), any(), any(), any(), any(), any());
	}

	@Test
	void deveRegistrarFalhaAposEsgotarTodasTentativas() {
		LocalDate data = LocalDate.of(2026, 8, 1);
		when(fonteRepository.findByCodigo("INPE")).thenReturn(Optional.of(fonte));

		when(client.baixarEProcessar(data))
				.thenThrow(new InpeTimeoutException("Timeout persistente"));

		ResultadoColetaQueimada falha = ResultadoColetaQueimada.rejeitado(2L, "INPE", data, 0, 0, "TIMEOUT", "Timeout persistente");
		when(publicacaoService.registrarFalhaColeta(eq(fonte), eq(data), eq("csv-v1"), eq("TIMEOUT"), any(), any(), any()))
				.thenReturn(falha);

		ResultadoColetaQueimada resultado = service.executarColeta(data);

		assertThat(resultado.status()).isEqualTo(StatusLoteQueimada.REJEITADO);
		assertThat(resultado.codigoErro()).isEqualTo("TIMEOUT");
		verify(client, times(3)).baixarEProcessar(data);
		verify(publicacaoService, never()).publicarLoteFocos(any(), any(), any(), any(), any(), any(), any());

		double count = meterRegistry.get("arqueatec.queimadas.coletas")
				.tag("fonte", "INPE")
				.tag("resultado", "falha")
				.tag("motivo", "TIMEOUT")
				.counter()
				.count();
		assertThat(count).isEqualTo(1.0);
	}

	@Test
	void deveAbortarSeFonteEstiverInativa() {
		LocalDate data = LocalDate.of(2026, 8, 1);
		FonteQueimada inativa = FonteQueimada.criar("INPE", "Programa Queimadas", "https://dataserver-coids.inpe.br", "Public", "v1");
		inativa.desativar(1L);

		when(fonteRepository.findByCodigo("INPE")).thenReturn(Optional.of(inativa));

		ResultadoColetaQueimada resultado = service.executarColeta(data);

		assertThat(resultado.status()).isEqualTo(StatusLoteQueimada.REJEITADO);
		assertThat(resultado.codigoErro()).isEqualTo("FONTE_INATIVA");
		verify(client, never()).baixarEProcessar(any());
	}

	@Test
	void deveProcessarSomenteDiasPendentesDoMes() {
		YearMonth mes = YearMonth.of(2026, 8);
		LocalDate jaPublicado = mes.atDay(1);
		LocalDate pendente = mes.atDay(2);
		Path arquivoPublicado = Path.of("dia-01.csv");
		Path arquivoPendente = Path.of("dia-02.csv");

		when(fonteRepository.findByCodigo("INPE")).thenReturn(Optional.of(fonte));
		when(client.baixarEParticionarMensal(eq(mes), any())).thenReturn(
				new InpeCsvParser.ParticionamentoMensal(
						Map.of(jaPublicado, arquivoPublicado, pendente, arquivoPendente),
						"hash-mensal", 20));
		InpeCsvParser.ResultadoParse parse = new InpeCsvParser.ResultadoParse(List.of(), "hash-dia-02", 12);
		when(client.processarParticaoDiaria(arquivoPendente)).thenReturn(parse);
		when(publicacaoService.publicarLoteFocos(
				eq(fonte), eq(pendente), eq("csv-mensal-dia-v2"), eq("hash-dia-02"),
				any(), any(), any()))
				.thenReturn(ResultadoColetaQueimada.sucesso(2L, "INPE", pendente, 12, 10, 2));

		ColetaInpeService.ResultadoColetaMensal resultado = service.executarColetaMensal(
				mes, Set.of(pendente));

		assertThat(resultado.diasPublicados()).containsExactly(pendente);
		assertThat(resultado.diasComFalha()).isEmpty();
		assertThat(resultado.recebidos()).isEqualTo(12);
		assertThat(resultado.aceitos()).isEqualTo(10);
		verify(client, never()).processarParticaoDiaria(arquivoPublicado);
		verify(publicacaoService, never()).publicarLoteFocos(
				any(), eq(jaPublicado), any(), any(), any(), any(), any());
	}

	@Test
	void devePreservarSucessosQuandoUmDiaDoMesFalhar() {
		YearMonth mes = YearMonth.of(2026, 8);
		LocalDate primeiroDia = mes.atDay(1);
		LocalDate segundoDia = mes.atDay(2);
		Path primeiroArquivo = Path.of("dia-01.csv");
		Path segundoArquivo = Path.of("dia-02.csv");

		when(fonteRepository.findByCodigo("INPE")).thenReturn(Optional.of(fonte));
		when(client.baixarEParticionarMensal(eq(mes), any())).thenReturn(
				new InpeCsvParser.ParticionamentoMensal(
						Map.of(primeiroDia, primeiroArquivo, segundoDia, segundoArquivo),
						"hash-mensal", 20));
		when(client.processarParticaoDiaria(primeiroArquivo)).thenReturn(
				new InpeCsvParser.ResultadoParse(List.of(), "hash-dia-01", 7));
		when(client.processarParticaoDiaria(segundoArquivo))
				.thenThrow(new IllegalStateException("falha simulada no segundo dia"));
		when(publicacaoService.publicarLoteFocos(
				eq(fonte), eq(primeiroDia), eq("csv-mensal-dia-v2"), eq("hash-dia-01"),
				any(), any(), any()))
				.thenReturn(ResultadoColetaQueimada.sucesso(1L, "INPE", primeiroDia, 7, 7, 0));

		ColetaInpeService.ResultadoColetaMensal resultado = service.executarColetaMensal(
				mes, Set.of(primeiroDia, segundoDia));

		assertThat(resultado.diasPublicados()).containsExactly(primeiroDia);
		assertThat(resultado.diasComFalha()).containsExactly(segundoDia);
		assertThat(resultado.recebidos()).isEqualTo(7);
		assertThat(resultado.aceitos()).isEqualTo(7);
		verify(publicacaoService).publicarLoteFocos(
				any(), eq(primeiroDia), any(), any(), any(), any(), any());
		verify(publicacaoService, never()).publicarLoteFocos(
				any(), eq(segundoDia), any(), any(), any(), any(), any());
	}
}
