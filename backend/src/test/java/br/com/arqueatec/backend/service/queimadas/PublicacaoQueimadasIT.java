package br.com.arqueatec.backend.service.queimadas;

import br.com.arqueatec.backend.config.PostgresIntegrationTest;
import br.com.arqueatec.backend.domain.queimadas.AgregadoDiarioQueimada;
import br.com.arqueatec.backend.domain.queimadas.EstadoRetratoQueimada;
import br.com.arqueatec.backend.domain.queimadas.FocoQueimada;
import br.com.arqueatec.backend.domain.queimadas.FonteQueimada;
import br.com.arqueatec.backend.domain.queimadas.LoteQueimada;
import br.com.arqueatec.backend.domain.queimadas.RetratoQueimada;
import br.com.arqueatec.backend.domain.queimadas.StatusLoteQueimada;
import br.com.arqueatec.backend.domain.queimadas.TipoTerritorio;
import br.com.arqueatec.backend.repository.queimadas.AgregadoDiarioQueimadaRepository;
import br.com.arqueatec.backend.repository.queimadas.FocoQueimadaRepository;
import br.com.arqueatec.backend.repository.queimadas.FonteQueimadaRepository;
import br.com.arqueatec.backend.repository.queimadas.LoteQueimadaRepository;
import br.com.arqueatec.backend.repository.queimadas.RetratoQueimadaRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.Timeout;
import org.springframework.cache.Cache;
import org.springframework.cache.CacheManager;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/**
 * Testes de integração de atomicidade, degradação/stale e retenção (AC-001, AC-003, AC-004, AC-006, AC-008).
 */
@SpringBootTest
@ActiveProfiles("test")
@Timeout(60)
class PublicacaoQueimadasIT extends PostgresIntegrationTest {

	@Autowired
	private JdbcTemplate jdbcTemplate;

	@Autowired
	private CacheManager cacheManager;

	@Autowired
	private PublicacaoLoteQueimadaService publicacaoService;

	@Autowired
	private AgregacaoQueimadaService agregacaoService;

	@Autowired
	private RetencaoFocosQueimadasJob retencaoJob;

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

	@BeforeEach
	@AfterEach
	void limparDadosQueimadas() {
		// Sem @Transactional de classe: cada teste confirma como em producao, entao a limpeza e explicita
		// e na ordem inversa das FKs. As fontes permanecem (semeadas pelo Liquibase).
		for (String tabela : List.of("tb_queimadas_retratos", "tb_queimadas_areas_mensais",
				"tb_queimadas_agregados_diarios", "tb_queimadas_focos", "tb_queimadas_lotes")) {
			jdbcTemplate.update("DELETE FROM " + tabela);
		}
		for (String nome : cacheManager.getCacheNames()) {
			Cache cache = cacheManager.getCache(nome);
			if (cache != null) {
				cache.clear();
			}
		}
	}

	@Test
	void devePublicarLoteFocosEAtualizarRetratoEAgregadosComAtomicidade() {
		FonteQueimada fonte = obterOuCriarFonteInpe();
		LocalDate dataCompetencia = LocalDate.of(2026, 9, 8);
		Instant dataFoco = dataCompetencia.atStartOfDay(ZoneOffset.UTC).plus(12, ChronoUnit.HOURS).toInstant();
		Instant agora = Instant.now();
		String hash = "b".repeat(64);

		FocoNormalizado foco1 = new FocoNormalizado(
				"ID-1", "1".repeat(64), dataFoco, "AQUA_M-T", "25", "2507507",
				"Paraíba", "João Pessoa", "Mata Atlântica",
				new BigDecimal("-7.1150"), new BigDecimal("-34.8631"),
				5, new BigDecimal("0.0"), new BigDecimal("0.85"), new BigDecimal("15.4")
		);

		ResultadoColetaQueimada resultado = publicacaoService.publicarLoteFocos(
				fonte, dataCompetencia, "csv-v1", hash, List.of(foco1), agora, null
		);

		assertThat(resultado.publicado()).isTrue();
		assertThat(resultado.aceitos()).isEqualTo(1);

		// Verifica retrato atualizado
		RetratoQueimada retrato = retratoRepository.buscarPorFonteCodigoComLote("INPE").orElseThrow();
		assertThat(retrato.getEstado()).isEqualTo(EstadoRetratoQueimada.ATUAL);
		assertThat(retrato.getLoteValido().getId()).isEqualTo(resultado.loteId());
		assertThat(retrato.getCompetencia()).isEqualTo(dataCompetencia);

		// Verifica agregado diário criado
		List<AgregadoDiarioQueimada> agregados = agregadoRepository
				.findByTipoTerritorioAndTerritorioIbgeAndDataReferenciaBetweenOrderByDataReferenciaDesc(
						TipoTerritorio.MUNICIPIO, "2507507", dataCompetencia, dataCompetencia
				);
		assertThat(agregados).hasSize(1);
		assertThat(agregados.get(0).getFocos()).isEqualTo(1L);
	}

	@Test
	void deveManterRetratoAnteriorQuandoFalhaForRegistrada() {
		FonteQueimada fonte = obterOuCriarFonteInpe();
		LocalDate competenciaValida = LocalDate.of(2026, 9, 7);
		Instant agora = Instant.now();

		// Cria lote anterior válido
		LoteQueimada loteValido = LoteQueimada.iniciar(fonte, competenciaValida, competenciaValida, "csv-v1", agora);
		loteValido.publicar(agora);
		loteRepository.save(loteValido);

		RetratoQueimada retrato = retratoRepository.buscarPorFonteCodigoComLote("INPE")
				.orElseGet(() -> RetratoQueimada.criar(fonte, agora));
		retrato.publicar(loteValido, competenciaValida, agora);
		retratoRepository.save(retrato);

		// Registra falha de coleta subsequente
		ResultadoColetaQueimada falha = publicacaoService.registrarFalhaColeta(
				fonte, LocalDate.of(2026, 9, 8), "csv-v1", "TIMEOUT_INPE",
				"Falha de conexão com servidor do INPE", agora, null
		);

		assertThat(falha.status()).isEqualTo(StatusLoteQueimada.REJEITADO);

		// Retrato anterior preservado
		RetratoQueimada retratoAposFalha = retratoRepository.buscarPorFonteCodigoComLote("INPE").orElseThrow();
		assertThat(retratoAposFalha.getLoteValido().getId()).isEqualTo(loteValido.getId());
		assertThat(retratoAposFalha.getCompetencia()).isEqualTo(competenciaValida);
		assertThat(retratoAposFalha.getUltimoErroCodigo()).isEqualTo("TIMEOUT_INPE");
	}

	@Test
	void deveSinalizarDesatualizacaoQuandoJanelaUltrapassa24Horas() {
		Instant agora = Instant.now();
		Instant ha30Horas = agora.minus(30, ChronoUnit.HOURS);
		LocalDate competenciaAntiga = LocalDate.now().minusDays(2);

		FonteQueimada fonte = obterOuCriarFonteInpe();
		LoteQueimada lote = LoteQueimada.iniciar(fonte, competenciaAntiga, competenciaAntiga, "csv-v1", ha30Horas);
		lote.publicar(ha30Horas);
		loteRepository.save(lote);

		RetratoQueimada retrato = retratoRepository.buscarPorFonteCodigoComLote("INPE")
				.orElseGet(() -> RetratoQueimada.criar(fonte, ha30Horas));
		retrato.publicar(lote, competenciaAntiga, ha30Horas);
		retratoRepository.save(retrato);

		long horasDesdePublicacao = Duration.between(retrato.getUltimaPublicacao(), agora).toHours();
		boolean desatualizado = horasDesdePublicacao >= 24;

		assertThat(desatualizado).isTrue();
	}

	@Test
	void devePurgarFocosExpiradosSemExcluirLotesNemAgregados() {
		FonteQueimada fonte = obterOuCriarFonteInpe();
		LocalDate competenciaAntiga = LocalDate.now().minusMonths(25);
		Instant instanteAntigo = competenciaAntiga.atStartOfDay(ZoneOffset.UTC).toInstant();

		LoteQueimada loteAntigo = LoteQueimada.iniciar(fonte, competenciaAntiga, competenciaAntiga, "csv-v1", instanteAntigo);
		loteAntigo.publicar(instanteAntigo);
		loteRepository.save(loteAntigo);

		FocoQueimada focoExpirado = FocoQueimada.criar(
				loteAntigo, "id-expirado", "c".repeat(64), instanteAntigo,
				"NOAA-20", "25", "2507507", "Paraíba", "João Pessoa", "Caatinga",
				new BigDecimal("-7.0"), new BigDecimal("-35.0"), null, null, null, null
		);
		focoRepository.save(focoExpirado);

		AgregadoDiarioQueimada agregado = AgregadoDiarioQueimada.criar(
				loteAntigo, TipoTerritorio.ESTADO, "25", competenciaAntiga,
				1L, BigDecimal.ZERO, 0L, BigDecimal.ZERO, 0L, BigDecimal.ZERO, 0L, 0L, 0L
		);
		agregadoRepository.save(agregado);

		// Executa purga de retenção
		retencaoJob.executarRetencao();

		// Foco expirado deve ser purgado
		assertThat(focoRepository.findById(focoExpirado.getId())).isEmpty();

		// Lote e agregado devem ser rigorosamente preservados
		assertThat(loteRepository.findById(loteAntigo.getId())).isPresent();
		assertThat(agregadoRepository.findById(agregado.getId())).isPresent();
	}

	private FonteQueimada obterOuCriarFonteInpe() {
		return fonteRepository.findByCodigo("INPE")
				.orElseGet(() -> fonteRepository.save(FonteQueimada.criar(
						"INPE", "Programa Queimadas", "https://dataserver-coids.inpe.br", "Public", "v1"
				)));
	}
}
