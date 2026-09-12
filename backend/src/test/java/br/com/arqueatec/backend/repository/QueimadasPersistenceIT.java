package br.com.arqueatec.backend.repository;

import br.com.arqueatec.backend.config.PostgresIntegrationTest;
import br.com.arqueatec.backend.domain.queimadas.AgregadoDiarioQueimada;
import br.com.arqueatec.backend.domain.queimadas.AreaMensalQueimada;
import br.com.arqueatec.backend.domain.queimadas.FocoQueimada;
import br.com.arqueatec.backend.domain.queimadas.FonteQueimada;
import br.com.arqueatec.backend.domain.queimadas.LoteQueimada;
import br.com.arqueatec.backend.domain.queimadas.RetratoQueimada;
import br.com.arqueatec.backend.domain.queimadas.TipoTerritorio;
import br.com.arqueatec.backend.repository.queimadas.AgregadoDiarioQueimadaRepository;
import br.com.arqueatec.backend.repository.queimadas.AreaMensalQueimadaRepository;
import br.com.arqueatec.backend.repository.queimadas.FocoQueimadaRepository;
import br.com.arqueatec.backend.repository.queimadas.FonteQueimadaRepository;
import br.com.arqueatec.backend.repository.queimadas.LoteQueimadaRepository;
import br.com.arqueatec.backend.repository.queimadas.RetratoQueimadaRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
@ActiveProfiles("test")
@Transactional
class QueimadasPersistenceIT extends PostgresIntegrationTest {

	@Autowired
	private FonteQueimadaRepository fonteRepository;

	@Autowired
	private LoteQueimadaRepository loteRepository;

	@Autowired
	private RetratoQueimadaRepository retratoRepository;

	@Autowired
	private FocoQueimadaRepository focoRepository;

	@Autowired
	private AgregadoDiarioQueimadaRepository agregadoRepository;

	@Autowired
	private AreaMensalQueimadaRepository areaRepository;

	@Test
	void devePersistirEConsultarEntidadesERelacionamentos() {
		// 1. Fonte
		FonteQueimada fonte = fonteRepository.findByCodigo("INPE")
				.orElseGet(() -> fonteRepository.save(FonteQueimada.criar("INPE_TEST", "Fonte Teste",
						"https://example.org/inpe", "CC-BY", "dedup-v1")));
		assertThat(fonte.getId()).isNotNull();

		// 2. Lote
		Instant inicio = Instant.parse("2026-08-01T10:00:00Z");
		Instant fim = Instant.parse("2026-08-01T10:10:00Z");
		LocalDate dataRef = LocalDate.of(2026, 8, 1);

		LoteQueimada lote = LoteQueimada.iniciar(fonte, dataRef, dataRef, "v1", inicio);
		lote.registrarHashConteudo("c".repeat(64));
		lote.registrarContagens(1, 1, 0, 0);
		lote.publicar(fim);
		lote = loteRepository.save(lote);
		assertThat(lote.getId()).isNotNull();

		// 3. Retrato
		RetratoQueimada retrato = retratoRepository.findByFonteId(fonte.getId())
				.orElseGet(() -> RetratoQueimada.criar(fonte, inicio));
		retrato.publicar(lote, dataRef, fim);
		retrato = retratoRepository.save(retrato);
		assertThat(retrato.getId()).isNotNull();

		// 4. Foco
		FocoQueimada foco = FocoQueimada.criar(lote, "ORIG-1", "d".repeat(64), inicio,
				"NOAA-20", "25", "2507507", "Paraíba", "João Pessoa", "Caatinga",
				new BigDecimal("-7.115320"), new BigDecimal("-34.861000"),
				5, new BigDecimal("1.2000"), new BigDecimal("0.750000"), new BigDecimal("15.2000"));
		foco = focoRepository.save(foco);
		assertThat(foco.getId()).isNotNull();
		assertThat(focoRepository.existsByChaveDeduplicacao("d".repeat(64))).isTrue();

		// 5. Agregado Diário
		AgregadoDiarioQueimada agregado = AgregadoDiarioQueimada.criar(lote, TipoTerritorio.MUNICIPIO,
				"2507507", dataRef, 1, new BigDecimal("0.750000"), 1,
				new BigDecimal("15.2000"), 1, new BigDecimal("1.2000"), 1, 5, 1);
		agregado = agregadoRepository.save(agregado);
		assertThat(agregado.getId()).isNotNull();

		AgregadoDiarioQueimadaRepository.ResumoAgregadoProjecao resumo = agregadoRepository.calcularResumoJanela(
				TipoTerritorio.MUNICIPIO, "2507507", dataRef, dataRef);
		assertThat(resumo.getTotalFocos()).isEqualTo(1L);

		// 6. Área Mensal
		AreaMensalQueimada area = AreaMensalQueimada.criar(lote, TipoTerritorio.MUNICIPIO,
				"2507507", dataRef, new BigDecimal("45.5000"));
		area = areaRepository.save(area);
		assertThat(area.getId()).isNotNull();

		AreaMensalQueimadaRepository.SomaAreaMensalProjecao soma = areaRepository.somarHectaresNaJanela(
				TipoTerritorio.MUNICIPIO, "2507507", dataRef, dataRef);
		assertThat(soma.getTotalHectares()).isEqualByComparingTo("45.5000");
		assertThat(soma.getMesesContidos()).isEqualTo(1L);
	}
}
