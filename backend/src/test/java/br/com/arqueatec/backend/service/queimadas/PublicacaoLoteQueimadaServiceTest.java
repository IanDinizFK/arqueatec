package br.com.arqueatec.backend.service.queimadas;

import br.com.arqueatec.backend.domain.queimadas.FonteQueimada;
import br.com.arqueatec.backend.domain.queimadas.LoteQueimada;
import br.com.arqueatec.backend.domain.queimadas.RetratoQueimada;
import br.com.arqueatec.backend.domain.queimadas.StatusLoteQueimada;
import br.com.arqueatec.backend.repository.queimadas.FocoQueimadaRepository;
import br.com.arqueatec.backend.repository.queimadas.LoteQueimadaRepository;
import br.com.arqueatec.backend.repository.queimadas.RetratoQueimadaRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class PublicacaoLoteQueimadaServiceTest {

	@Mock
	private LoteQueimadaRepository loteRepository;

	@Mock
	private RetratoQueimadaRepository retratoRepository;

	@Mock
	private FocoQueimadaRepository focoRepository;

	@Mock
	private DeduplicadorFocoService deduplicador;

	private PublicacaoLoteQueimadaService service;
	private FonteQueimada fonte;

	@BeforeEach
	void setUp() {
		service = new PublicacaoLoteQueimadaService(loteRepository, retratoRepository, focoRepository, deduplicador);
		fonte = FonteQueimada.criar("INPE", "Programa Queimadas", "https://dataserver-coids.inpe.br", "Public", "v1");
	}

	@Test
	void devePublicarLoteFocosEAtualizarRetrato() {
		LocalDate data = LocalDate.of(2026, 8, 1);
		Instant inicio = Instant.parse("2026-08-01T10:00:00Z");
		String hash = "a".repeat(64);

		FocoNormalizado foco = new FocoNormalizado("ID-1", "c".repeat(64), inicio, "NOAA-20",
				"25", "2507507", "PB", "JP", "Caatinga",
				new BigDecimal("-7.1"), new BigDecimal("-34.8"), 10,
				new BigDecimal("0.5"), new BigDecimal("0.8"), new BigDecimal("15.0"));

		when(loteRepository.buscarPorFonteCodigoEHash(fonte.getCodigo(), hash))
				.thenReturn(Optional.empty());

		when(loteRepository.save(any(LoteQueimada.class)))
				.thenAnswer(inv -> inv.getArgument(0));

		when(deduplicador.deduplicar(anyList()))
				.thenReturn(new ResultadoDeduplicacao(List.of(foco), 1, 1, 0));

		RetratoQueimada retratoExistente = RetratoQueimada.criar(fonte, inicio);
		when(retratoRepository.findByFonteId(fonte.getId()))
				.thenReturn(Optional.of(retratoExistente));
		when(retratoRepository.save(any(RetratoQueimada.class)))
				.thenAnswer(inv -> inv.getArgument(0));

		ResultadoColetaQueimada resultado = service.publicarLoteFocos(fonte, data, "csv-v1", hash,
				List.of(foco), inicio, 1L);

		assertThat(resultado.status()).isEqualTo(StatusLoteQueimada.PUBLICADO);
		assertThat(resultado.recebidos()).isEqualTo(1);
		assertThat(resultado.aceitos()).isEqualTo(1);
		assertThat(resultado.deduplicados()).isEqualTo(0);
		assertThat(resultado.publicado()).isTrue();

		verify(focoRepository).saveAll(anyList());
		assertThat(retratoExistente.getLoteValido()).isNotNull();
		assertThat(retratoExistente.isAtual()).isTrue();
	}

	@Test
	void deveGarantirIdempotenciaQuandoHashJaPublicado() {
		LocalDate data = LocalDate.of(2026, 8, 1);
		String hash = "b".repeat(64);

		LoteQueimada lotePublicado = LoteQueimada.iniciar(fonte, data, data, "v1", Instant.now());
		lotePublicado.publicar(Instant.now());

		when(loteRepository.buscarPorFonteCodigoEHash(fonte.getCodigo(), hash))
				.thenReturn(Optional.of(lotePublicado));

		ResultadoColetaQueimada resultado = service.publicarLoteFocos(fonte, data, "csv-v1", hash,
				List.of(), Instant.now(), 1L);

		assertThat(resultado.status()).isEqualTo(StatusLoteQueimada.PUBLICADO);
		assertThat(resultado.publicado()).isFalse(); // Ignorado idempotente
		assertThat(resultado.erroResumido()).contains("idempotente");

		verify(focoRepository, never()).saveAll(anyList());
		verify(deduplicador, never()).deduplicar(anyList());
	}

	@Test
	void cargaHistoricaNaoDeveRetrocederRetratoMaisRecente() {
		LocalDate dataHistorica = LocalDate.of(2026, 7, 1);
		LocalDate dataAtual = LocalDate.of(2026, 8, 1);
		Instant inicio = Instant.parse("2026-08-02T10:00:00Z");
		String hash = "d".repeat(64);

		LoteQueimada loteAtual = LoteQueimada.iniciar(fonte, dataAtual, dataAtual, "v1", inicio);
		loteAtual.publicar(inicio);
		RetratoQueimada retrato = RetratoQueimada.criar(fonte, inicio);
		retrato.publicar(loteAtual, dataAtual, inicio);

		when(loteRepository.buscarPorFonteCodigoEHash(fonte.getCodigo(), hash)).thenReturn(Optional.empty());
		when(loteRepository.save(any(LoteQueimada.class))).thenAnswer(inv -> inv.getArgument(0));
		when(deduplicador.deduplicar(anyList()))
				.thenReturn(new ResultadoDeduplicacao(List.of(), 0, 0, 0));
		when(retratoRepository.findByFonteId(fonte.getId())).thenReturn(Optional.of(retrato));

		ResultadoColetaQueimada resultado = service.publicarLoteFocos(fonte, dataHistorica, "csv-v1", hash,
				List.of(), inicio, 1L);

		assertThat(resultado.publicado()).isTrue();
		assertThat(retrato.getCompetencia()).isEqualTo(dataAtual);
		assertThat(retrato.getLoteValido()).isSameAs(loteAtual);
		verify(retratoRepository, never()).save(any(RetratoQueimada.class));
	}

	@Test
	void deveRegistrarFalhaEAtualizarRetratoPreservandoLoteAnterior() {
		LocalDate data = LocalDate.of(2026, 8, 1);
		Instant inicio = Instant.parse("2026-08-01T10:00:00Z");

		LoteQueimada loteAnteriorValido = LoteQueimada.iniciar(fonte, data.minusDays(1), data.minusDays(1), "v1", inicio);
		loteAnteriorValido.publicar(inicio);

		RetratoQueimada retrato = RetratoQueimada.criar(fonte, inicio);
		retrato.publicar(loteAnteriorValido, data.minusDays(1), inicio);

		when(loteRepository.save(any(LoteQueimada.class))).thenAnswer(inv -> inv.getArgument(0));
		when(retratoRepository.findByFonteId(fonte.getId())).thenReturn(Optional.of(retrato));
		when(retratoRepository.save(any(RetratoQueimada.class))).thenAnswer(inv -> inv.getArgument(0));

		ResultadoColetaQueimada falha = service.registrarFalhaColeta(fonte, data, "v1",
				"TIMEOUT", "Timeout na leitura", inicio, 2L);

		assertThat(falha.status()).isEqualTo(StatusLoteQueimada.REJEITADO);
		assertThat(falha.codigoErro()).isEqualTo("TIMEOUT");

		// Retrato preserva o lote válido anterior
		assertThat(retrato.getLoteValido()).isSameAs(loteAnteriorValido);
		assertThat(retrato.getUltimoErroCodigo()).isEqualTo("TIMEOUT");
		assertThat(retrato.isDesatualizado()).isTrue();
	}
}
