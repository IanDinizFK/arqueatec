package br.com.arqueatec.backend.service.queimadas;

import br.com.arqueatec.backend.repository.queimadas.FocoQueimadaRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatIllegalArgumentException;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class DeduplicadorFocoServiceTest {

	@Mock
	private FocoQueimadaRepository focoRepository;

	private DeduplicadorFocoService deduplicador;
	private NormalizadorFocoService normalizador;

	@BeforeEach
	void setUp() {
		deduplicador = new DeduplicadorFocoService(focoRepository);
		normalizador = new NormalizadorFocoService(deduplicador);
	}

	@Test
	void deveGerarSha256PorUuidQuandoPresente() {
		Instant agora = Instant.parse("2026-08-01T12:00:00Z");
		BigDecimal lat = new BigDecimal("-7.115320");
		BigDecimal lon = new BigDecimal("-34.861000");

		String chave1 = deduplicador.calcularChaveDeduplicacao("INPE", "uuid-1234", "2507507", lat, lon, agora);
		String chave2 = deduplicador.calcularChaveDeduplicacao("INPE", "UUID-1234", "2507507", lat, lon, agora);
		String chaveFonteDiferente = deduplicador.calcularChaveDeduplicacao("OUTRA", "uuid-1234", "2507507", lat, lon, agora);

		assertThat(chave1).hasSize(64).matches("^[0-9a-f]{64}$");
		assertThat(chave1).isEqualTo(chave2); // Case insensitive para fonte e UUID
		assertThat(chave1).isNotEqualTo(chaveFonteDiferente);
	}

	@Test
	void deveUsarFallbackExatoQuandoUuidAusenteSemArredondarCoordenadas() {
		Instant data = Instant.parse("2026-08-01T12:00:00Z");
		BigDecimal lat1 = new BigDecimal("-7.115320");
		BigDecimal lat2 = new BigDecimal("-7.115321"); // Diferença mínima não-arredondada
		BigDecimal lon = new BigDecimal("-34.861000");

		String chaveOriginal = deduplicador.calcularChaveDeduplicacao("INPE", null, "2507507", lat1, lon, data);
		String chaveOutraLat = deduplicador.calcularChaveDeduplicacao("INPE", "", "2507507", lat2, lon, data);
		String chaveOutroInstante = deduplicador.calcularChaveDeduplicacao("INPE", null, "2507507", lat1, lon,
				Instant.parse("2026-08-01T12:00:01Z"));

		assertThat(chaveOriginal).hasSize(64);
		assertThat(chaveOriginal).isNotEqualTo(chaveOutraLat);
		assertThat(chaveOriginal).isNotEqualTo(chaveOutroInstante);
	}

	@Test
	void deveDeduplicarNoLoteEContraOBancoDeDados() {
		FocoNormalizado foco1 = criarFocoNormalizado("foco-1", "hash-1");
		FocoNormalizado foco1Repetido = criarFocoNormalizado("foco-1-dup", "hash-1");
		FocoNormalizado foco2NoBanco = criarFocoNormalizado("foco-2", "hash-2");
		FocoNormalizado foco3Novo = criarFocoNormalizado("foco-3", "hash-3");

		when(focoRepository.buscarChavesExistentes(anyCollection()))
				.thenReturn(Set.of("hash-2"));

		ResultadoDeduplicacao resultado = deduplicador.deduplicar(
				List.of(foco1, foco1Repetido, foco2NoBanco, foco3Novo));

		assertThat(resultado.totalRecebidos()).isEqualTo(4);
		assertThat(resultado.totalAceitos()).isEqualTo(2); // foco1 e foco3Novo
		assertThat(resultado.totalDeduplicados()).isEqualTo(2); // foco1Repetido e foco2NoBanco
		assertThat(resultado.focosAceitos()).extracting(FocoNormalizado::idOrigem)
				.containsExactly("foco-1", "foco-3");
	}

	@Test
	void deveNormalizarFocoValidoEDiferenciarNuloDeLinhaInvalida() {
		FocoBrutoInput validoComNulos = new FocoBrutoInput(
				"UUID-999", "AQUA_M-T", "2026-08-01 14:30:00",
				"25", "2507507", "Paraíba", "João Pessoa", "Caatinga",
				"-7.115320", "-34.861000", "-999", "null", "", null);

		FocoNormalizado normalizado = normalizador.normalizar(validoComNulos, "INPE");

		assertThat(normalizado.idOrigem()).isEqualTo("UUID-999");
		assertThat(normalizado.deteccaoGmt()).isEqualTo(Instant.parse("2026-08-01T14:30:00Z"));
		assertThat(normalizado.latitude()).isEqualByComparingTo("-7.115320");
		assertThat(normalizado.longitude()).isEqualByComparingTo("-34.861000");
		assertThat(normalizado.diasSemChuva()).isNull();
		assertThat(normalizado.precipitacao()).isNull();
		assertThat(normalizado.riscoFogo()).isNull();
		assertThat(normalizado.frp()).isNull();
		assertThat(normalizado.chaveDeduplicacao()).hasSize(64);

		// Linhas inválidas devem lançar exceção
		assertThatIllegalArgumentException().isThrownBy(() ->
				normalizador.normalizar(new FocoBrutoInput("U1", "SAT", "data-invalida",
						"25", "2507507", "PB", "JP", null, "-7", "-34", null, null, null, null), "INPE"));

		assertThatIllegalArgumentException().isThrownBy(() ->
				normalizador.normalizar(new FocoBrutoInput("U1", "SAT", "2026-08-01 14:30:00",
						"250", "2507507", "PB", "JP", null, "-7", "-34", null, null, null, null), "INPE"));

		assertThatIllegalArgumentException().isThrownBy(() ->
				normalizador.normalizar(new FocoBrutoInput("U1", "SAT", "2026-08-01 14:30:00",
						"25", "250750", "PB", "JP", null, "-7", "-34", null, null, null, null), "INPE"));

		assertThatIllegalArgumentException().isThrownBy(() ->
				normalizador.normalizar(new FocoBrutoInput("U1", "SAT", "2026-08-01 14:30:00",
						"25", "2507507", "PB", "JP", null, "95.0", "-34", null, null, null, null), "INPE"));

		assertThatIllegalArgumentException().isThrownBy(() ->
				normalizador.normalizar(new FocoBrutoInput("U1", "SAT", "2026-08-01 14:30:00",
						"25", "2507507", "PB", "JP", null, "-7", "-34", "-5", null, null, null), "INPE"));
	}

	private static FocoNormalizado criarFocoNormalizado(String idOrigem, String chave) {
		return new FocoNormalizado(idOrigem, chave, Instant.parse("2026-08-01T12:00:00Z"),
				"AQUA", "25", "2507507", "Paraíba", "João Pessoa", "Caatinga",
				new BigDecimal("-7.115320"), new BigDecimal("-34.861000"), 10,
				new BigDecimal("1.5"), new BigDecimal("0.8"), new BigDecimal("12.0"));
	}
}
