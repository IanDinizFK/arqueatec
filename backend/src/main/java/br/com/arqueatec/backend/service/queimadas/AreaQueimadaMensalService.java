package br.com.arqueatec.backend.service.queimadas;

import br.com.arqueatec.backend.domain.queimadas.AreaMensalQueimada;
import br.com.arqueatec.backend.domain.queimadas.FonteQueimada;
import br.com.arqueatec.backend.domain.queimadas.LoteQueimada;
import br.com.arqueatec.backend.domain.queimadas.RetratoQueimada;
import br.com.arqueatec.backend.domain.queimadas.TipoTerritorio;
import br.com.arqueatec.backend.integration.queimadas.mapbiomas.MapBiomasAreaRecord;
import br.com.arqueatec.backend.integration.queimadas.mapbiomas.MapBiomasClient;
import br.com.arqueatec.backend.integration.queimadas.mapbiomas.MapBiomasIntegrationException;
import br.com.arqueatec.backend.repository.queimadas.AreaMensalQueimadaRepository;
import br.com.arqueatec.backend.repository.queimadas.FonteQueimadaRepository;
import br.com.arqueatec.backend.repository.queimadas.LoteQueimadaRepository;
import br.com.arqueatec.backend.repository.queimadas.RetratoQueimadaRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.time.YearMonth;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;

/**
 * Serviço de sincronização e consulta de áreas queimadas mensais em hectares (MapBiomas).
 * Garante persistência idempotente e agregação restrita aos meses completos publicados
 * integralmente contidos no período solicitado (AC-004).
 */
@Service
public class AreaQueimadaMensalService {
	private static final Logger log = LoggerFactory.getLogger(AreaQueimadaMensalService.class);
	private static final String CODIGO_FONTE_MAPBIOMAS = "MAPBIOMAS";
	private static final String VERSAO_SCHEMA = "mapbiomas-api-v1";
	private static final int TAMANHO_LOTE_PERSISTENCIA = 500;

	private final MapBiomasClient mapBiomasClient;
	private final AreaMensalQueimadaRepository areaRepository;
	private final LoteQueimadaRepository loteRepository;
	private final RetratoQueimadaRepository retratoRepository;
	private final FonteQueimadaRepository fonteRepository;

	public AreaQueimadaMensalService(MapBiomasClient mapBiomasClient,
			AreaMensalQueimadaRepository areaRepository,
			LoteQueimadaRepository loteRepository,
			RetratoQueimadaRepository retratoRepository,
			FonteQueimadaRepository fonteRepository) {
		this.mapBiomasClient = Objects.requireNonNull(mapBiomasClient, "mapBiomasClient");
		this.areaRepository = Objects.requireNonNull(areaRepository, "areaRepository");
		this.loteRepository = Objects.requireNonNull(loteRepository, "loteRepository");
		this.retratoRepository = Objects.requireNonNull(retratoRepository, "retratoRepository");
		this.fonteRepository = Objects.requireNonNull(fonteRepository, "fonteRepository");
	}

	/**
	 * Identifica meses publicados pelo MapBiomas para o ano e sincroniza apenas
	 * as competências que ainda não estiverem persistidas no banco.
	 */
	@Transactional
	public int sincronizarCompetenciasAusentes(int ano, Long autorId) {
		FonteQueimada fonte = obterFonteMapBiomas();
		if (!fonte.isAtiva()) {
			log.warn("Sincronização do MapBiomas abortada: fonte inativa");
			return 0;
		}

		List<Integer> mesesDisponiveis = mapBiomasClient.consultarMesesDisponiveis(ano);
		log.info("Meses disponíveis no MapBiomas para o ano {}: {}", ano, mesesDisponiveis);

		int totalSincronizado = 0;
		for (int mes : mesesDisponiveis) {
			LocalDate competencia = LocalDate.of(ano, mes, 1);
			boolean jaExiste = areaRepository.findByTipoTerritorioAndTerritorioIbgeAndCompetencia(
					TipoTerritorio.BRASIL, "BR", competencia).isPresent();

			if (!jaExiste) {
				log.info("Sincronizando competência ausente do MapBiomas: {}", competencia);
				totalSincronizado += sincronizarCompetencia(competencia, autorId);
			} else {
				log.debug("Competência {} já persistida anteriormente. Ignorando.", competencia);
			}
		}

		return totalSincronizado;
	}

	/**
	 * Sincroniza e persiste de forma atômica e idempotente todos os registros de área
	 * em hectares para uma competência específica do MapBiomas.
	 */
	@Transactional
	public int sincronizarCompetencia(LocalDate competencia, Long autorId) {
		Objects.requireNonNull(competencia, "competencia");
		if (competencia.getDayOfMonth() != 1) {
			throw new IllegalArgumentException("Competência deve ser o primeiro dia do mês: " + competencia);
		}

		FonteQueimada fonte = obterFonteMapBiomas();
		Instant inicio = Instant.now();
		LocalDate fimCompetencia = competencia.plusMonths(1).minusDays(1);

		// Idempotência
		boolean jaExiste = areaRepository.findByTipoTerritorioAndTerritorioIbgeAndCompetencia(
				TipoTerritorio.BRASIL, "BR", competencia).isPresent();
		if (jaExiste) {
			log.info("Competência {} já sincronizada anteriormente. Nenhuma ação necessária.", competencia);
			return 0;
		}

		List<MapBiomasAreaRecord> records = mapBiomasClient.consultarAreasMensais(competencia);
		if (records.isEmpty()) {
			log.warn("Nenhum registro retornado pelo MapBiomas para a competência {}", competencia);
			return 0;
		}

		// 1. Inicia lote
		LoteQueimada lote = LoteQueimada.iniciar(fonte, competencia, fimCompetencia, VERSAO_SCHEMA, inicio, autorId);
		lote = loteRepository.save(lote);

		// 2. Persistência dos registros de área
		List<AreaMensalQueimada> entidades = new ArrayList<>();
		for (MapBiomasAreaRecord rec : records) {
			entidades.add(AreaMensalQueimada.criar(lote, rec.tipoTerritorio(), rec.territorioIbge(),
					competencia, rec.areaHectares(), autorId));
		}
		salvarEmLotes(entidades);

		// 3. Publica lote
		Instant agora = Instant.now();
		lote.registrarContagens(records.size(), records.size(), 0, 0);
		lote.publicar(agora, autorId);
		loteRepository.save(lote);

		// 4. Atualiza retrato do MapBiomas
		RetratoQueimada retrato = retratoRepository.findByFonteId(fonte.getId())
				.orElseGet(() -> RetratoQueimada.criar(fonte, inicio, autorId));
		retrato.publicar(lote, competencia, agora, autorId);
		retratoRepository.save(retrato);

		log.info("Competência {} do MapBiomas persistida com sucesso: {} registros (loteId={})",
				competencia, entidades.size(), lote.getId());

		return entidades.size();
	}

	/**
	 * Consulta a área queimada total em hectares somando apenas os meses completos
	 * publicados que estejam integralmente contidos na janela temporal especificada.
	 *
	 * @param tipo tipo territorial (BRASIL, ESTADO ou MUNICIPIO).
	 * @param territorioIbge código IBGE do território (ou "BR" para Brasil).
	 * @param inicioJanela data de início da janela.
	 * @param fimJanela data de término da janela.
	 * @return resumo com hectares somados e cobertura, ou motivo de indisponibilidade.
	 */
	public ResumoAreaMensal consultarAreaNaJanela(TipoTerritorio tipo, String territorioIbge,
			LocalDate inicioJanela, LocalDate fimJanela) {
		Objects.requireNonNull(tipo, "tipo");
		Objects.requireNonNull(inicioJanela, "inicioJanela");
		Objects.requireNonNull(fimJanela, "fimJanela");

		if (fimJanela.isBefore(inicioJanela)) {
			throw new IllegalArgumentException("fimJanela não pode ser anterior a inicioJanela");
		}

		String codigoNormalizado = tipo.validarENormalizarCodigo(territorioIbge);

		// Identifica os meses completos integralmente contidos no intervalo
		IntervaloMesesCompletos intervalo = calcularMesesIntegralmenteContidos(inicioJanela, fimJanela);
		if (intervalo == null) {
			return ResumoAreaMensal.indisponivel(
					"Nenhum mês completo publicado está integralmente contido no período selecionado");
		}

		AreaMensalQueimadaRepository.SomaAreaMensalProjecao projecao = areaRepository.somarHectaresNaJanela(
				tipo, codigoNormalizado, intervalo.primeiraCompetencia(), intervalo.ultimaCompetencia());

		if (projecao == null || projecao.getMesesContidos() == null || projecao.getMesesContidos() == 0) {
			return consultarAreaPublicadaNaFonte(tipo, codigoNormalizado, intervalo);
		}

		LocalDate inicioCobertura = projecao.getPrimeiraCompetencia();
		LocalDate fimCobertura = projecao.getUltimaCompetencia().plusMonths(1).minusDays(1);

		return ResumoAreaMensal.disponivel(
				projecao.getTotalHectares(),
				inicioCobertura,
				fimCobertura,
				projecao.getMesesContidos(),
				"MapBiomas"
		);
	}

	private ResumoAreaMensal consultarAreaPublicadaNaFonte(TipoTerritorio tipo, String territorioIbge,
			IntervaloMesesCompletos intervalo) {
		try {
			BigDecimal totalHectares = BigDecimal.ZERO;
			LocalDate primeiraCompetencia = null;
			LocalDate ultimaCompetencia = null;
			long mesesContidos = 0;

			for (int ano = intervalo.primeiraCompetencia().getYear();
					ano <= intervalo.ultimaCompetencia().getYear(); ano++) {
				int primeiroMesSolicitado = ano == intervalo.primeiraCompetencia().getYear()
						? intervalo.primeiraCompetencia().getMonthValue() : 1;
				int ultimoMesSolicitado = ano == intervalo.ultimaCompetencia().getYear()
						? intervalo.ultimaCompetencia().getMonthValue() : 12;
				List<Integer> mesesPublicados = mapBiomasClient.consultarMesesDisponiveis(ano).stream()
						.filter(mes -> mes >= primeiroMesSolicitado && mes <= ultimoMesSolicitado)
						.sorted()
						.toList();

				for (IntervaloNumerico faixa : agruparMesesConsecutivos(mesesPublicados)) {
					var area = mapBiomasClient.consultarAreaNoPeriodo(
							tipo, territorioIbge, ano, faixa.inicio(), faixa.fim());
					if (area.isEmpty()) {
						continue;
					}
					totalHectares = totalHectares.add(area.get());
					LocalDate inicioFaixa = LocalDate.of(ano, faixa.inicio(), 1);
					LocalDate fimFaixa = LocalDate.of(ano, faixa.fim(), 1);
					if (primeiraCompetencia == null || inicioFaixa.isBefore(primeiraCompetencia)) {
						primeiraCompetencia = inicioFaixa;
					}
					if (ultimaCompetencia == null || fimFaixa.isAfter(ultimaCompetencia)) {
						ultimaCompetencia = fimFaixa;
					}
					mesesContidos += faixa.fim() - faixa.inicio() + 1L;
				}
			}

			if (mesesContidos == 0 || primeiraCompetencia == null || ultimaCompetencia == null) {
				return ResumoAreaMensal.indisponivel(
						"O MapBiomas ainda não publicou um mês completo dentro do período selecionado");
			}

			return ResumoAreaMensal.disponivel(totalHectares, primeiraCompetencia,
					ultimaCompetencia.plusMonths(1).minusDays(1), mesesContidos, "MapBiomas");
		} catch (MapBiomasIntegrationException e) {
			log.warn("Consulta complementar ao MapBiomas indisponível: tipo={}, territorio={}, codigoErro={}",
					tipo, territorioIbge, e.getCodigoErro());
			return ResumoAreaMensal.indisponivel(
					"Área queimada temporariamente indisponível na fonte MapBiomas");
		}
	}

	private List<IntervaloNumerico> agruparMesesConsecutivos(List<Integer> meses) {
		if (meses.isEmpty()) {
			return List.of();
		}
		List<IntervaloNumerico> intervalos = new ArrayList<>();
		int inicio = meses.get(0);
		int fim = inicio;
		for (int indice = 1; indice < meses.size(); indice++) {
			int mes = meses.get(indice);
			if (mes == fim + 1) {
				fim = mes;
			} else {
				intervalos.add(new IntervaloNumerico(inicio, fim));
				inicio = mes;
				fim = mes;
			}
		}
		intervalos.add(new IntervaloNumerico(inicio, fim));
		return intervalos;
	}

	private record IntervaloNumerico(int inicio, int fim) {
	}

	private record IntervaloMesesCompletos(LocalDate primeiraCompetencia, LocalDate ultimaCompetencia) {
	}

	/**
	 * Um mês M é considerado integralmente contido se:
	 * primeiroDia(M) >= inicioJanela AND ultimoDia(M) <= fimJanela.
	 */
	private IntervaloMesesCompletos calcularMesesIntegralmenteContidos(LocalDate inicioJanela, LocalDate fimJanela) {
		YearMonth ymInicio = YearMonth.from(inicioJanela);
		YearMonth ymFim = YearMonth.from(fimJanela);

		// Se a janela começou depois do 1º dia do mês de início, esse mês não está completo
		YearMonth primeiroMesCompleto = inicioJanela.getDayOfMonth() == 1 ? ymInicio : ymInicio.plusMonths(1);

		// Se a janela terminou antes do último dia do mês de término, esse mês não está completo
		YearMonth ultimoMesCompleto = fimJanela.getDayOfMonth() == ymFim.lengthOfMonth() ? ymFim : ymFim.minusMonths(1);

		if (primeiroMesCompleto.isAfter(ultimoMesCompleto)) {
			return null;
		}

		return new IntervaloMesesCompletos(primeiroMesCompleto.atDay(1), ultimoMesCompleto.atDay(1));
	}

	private FonteQueimada obterFonteMapBiomas() {
		return fonteRepository.findByCodigo(CODIGO_FONTE_MAPBIOMAS)
				.orElseThrow(() -> new IllegalStateException("Fonte '" + CODIGO_FONTE_MAPBIOMAS + "' não cadastrada"));
	}

	private void salvarEmLotes(List<AreaMensalQueimada> entidades) {
		for (int i = 0; i < entidades.size(); i += TAMANHO_LOTE_PERSISTENCIA) {
			int fim = Math.min(i + TAMANHO_LOTE_PERSISTENCIA, entidades.size());
			areaRepository.saveAll(entidades.subList(i, fim));
		}
	}
}
