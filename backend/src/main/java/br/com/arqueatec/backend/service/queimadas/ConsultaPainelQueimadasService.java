package br.com.arqueatec.backend.service.queimadas;

import br.com.arqueatec.backend.config.QueimadasCacheConfig;
import br.com.arqueatec.backend.domain.queimadas.AgregadoDiarioQueimada;
import br.com.arqueatec.backend.domain.queimadas.EstadoRetratoQueimada;
import br.com.arqueatec.backend.domain.queimadas.RetratoQueimada;
import br.com.arqueatec.backend.domain.queimadas.TipoTerritorio;
import br.com.arqueatec.backend.exception.QueimadasDataUnavailableException;
import br.com.arqueatec.backend.repository.queimadas.AgregadoDiarioQueimadaRepository;
import br.com.arqueatec.backend.repository.queimadas.LoteQueimadaRepository;
import br.com.arqueatec.backend.repository.queimadas.RetratoQueimadaRepository;
import br.com.arqueatec.backend.domain.queimadas.StatusLoteQueimada;
import br.com.arqueatec.backend.web.dto.queimadas.PainelQueimadasResponse;
import br.com.arqueatec.backend.web.dto.queimadas.QueimadasRequestValidation;
import br.com.arqueatec.backend.web.dto.queimadas.TerritoriosQueimadasResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;

/**
 * Serviço de consulta do painel territorial analítico e agregados do mapa.
 * Consolida métricas diárias, ranking, variações percentuais e áreas mensais (AC-005).
 */
@Service
public class ConsultaPainelQueimadasService {
	private static final Logger log = LoggerFactory.getLogger(ConsultaPainelQueimadasService.class);
	private static final String FONTE_INPE = "INPE";

	private static final Map<String, String> NOMES_ESTADOS = Map.ofEntries(
			Map.entry("11", "Rondônia"), Map.entry("12", "Acre"), Map.entry("13", "Amazonas"),
			Map.entry("14", "Roraima"), Map.entry("15", "Pará"), Map.entry("16", "Amapá"),
			Map.entry("17", "Tocantins"), Map.entry("21", "Maranhão"), Map.entry("22", "Piauí"),
			Map.entry("23", "Ceará"), Map.entry("24", "Rio Grande do Norte"), Map.entry("25", "Paraíba"),
			Map.entry("26", "Pernambuco"), Map.entry("27", "Alagoas"), Map.entry("28", "Sergipe"),
			Map.entry("29", "Bahia"), Map.entry("31", "Minas Gerais"), Map.entry("32", "Espírito Santo"),
			Map.entry("33", "Rio de Janeiro"), Map.entry("35", "São Paulo"), Map.entry("41", "Paraná"),
			Map.entry("42", "Santa Catarina"), Map.entry("43", "Rio Grande do Sul"), Map.entry("50", "Mato Grosso do Sul"),
			Map.entry("51", "Mato Grosso"), Map.entry("52", "Goiás"), Map.entry("53", "Distrito Federal")
	);

	private final AgregadoDiarioQueimadaRepository agregadoRepository;
	private final RetratoQueimadaRepository retratoRepository;
	private final AreaQueimadaMensalService areaQueimadaService;
	private final br.com.arqueatec.backend.repository.queimadas.FocoQueimadaRepository focoRepository;
	private final LoteQueimadaRepository loteRepository;

	public ConsultaPainelQueimadasService(AgregadoDiarioQueimadaRepository agregadoRepository,
			RetratoQueimadaRepository retratoRepository,
			AreaQueimadaMensalService areaQueimadaService) {
		this(agregadoRepository, retratoRepository, areaQueimadaService, null, null);
	}

	@org.springframework.beans.factory.annotation.Autowired
	public ConsultaPainelQueimadasService(AgregadoDiarioQueimadaRepository agregadoRepository,
			RetratoQueimadaRepository retratoRepository,
			AreaQueimadaMensalService areaQueimadaService,
			br.com.arqueatec.backend.repository.queimadas.FocoQueimadaRepository focoRepository,
			LoteQueimadaRepository loteRepository) {
		this.agregadoRepository = Objects.requireNonNull(agregadoRepository, "agregadoRepository");
		this.retratoRepository = Objects.requireNonNull(retratoRepository, "retratoRepository");
		this.areaQueimadaService = Objects.requireNonNull(areaQueimadaService, "areaQueimadaService");
		this.focoRepository = focoRepository;
		this.loteRepository = loteRepository;
	}

	/**
	 * Consulta consolidada do painel analítico territorial para a janela selecionada.
	 */
	@Cacheable(value = QueimadasCacheConfig.CACHE_PAINEL, key = "'painel:' + #tipo + ':' + (#territorioId != null ? #territorioId : 'BR') + ':' + #janelaDias")
	@Transactional(readOnly = true)
	public PainelQueimadasResponse consultarPainel(TipoTerritorio tipo, String territorioId, int janelaDias) {
		return consultarPainel(tipo, territorioId, janelaDias, null, null);
	}

	@Cacheable(value = QueimadasCacheConfig.CACHE_PAINEL, key = "'painel:' + #tipo + ':' + (#territorioId != null ? #territorioId : 'BR') + ':' + #janelaDias + ':' + (#dataInicio != null ? #dataInicio : 'AUTO') + ':' + (#dataFim != null ? #dataFim : 'AUTO')")
	@Transactional(readOnly = true)
	public PainelQueimadasResponse consultarPainel(TipoTerritorio tipo, String territorioId, Integer janelaDias,
			LocalDate dataInicio, LocalDate dataFim) {
		String codigoNormalizado = QueimadasRequestValidation.validarTerritorioId(tipo, territorioId);

		RetratoQueimada retrato = obterRetratoValidoInpe();
		LocalDate competencia = retrato.getCompetencia();
		QueimadasRequestValidation.PeriodoConsulta periodo = QueimadasRequestValidation.resolverPeriodo(
				janelaDias, dataInicio, dataFim, competencia);
		int diasJanela = periodo.dias();
		LocalDate fimJanela = periodo.fim();
		LocalDate inicioJanela = periodo.inicio();

		LocalDate fimAnterior = inicioJanela.minusDays(1);
		LocalDate inicioAnterior = fimAnterior.minusDays(diasJanela - 1L);
		int diasDisponiveis = contarDiasPublicados(inicioJanela, fimJanela, diasJanela);
		boolean janelaCompleta = diasDisponiveis == diasJanela;

		boolean desatualizado = calcularEstadoDesatualizado(retrato);

		// 1. Resumo da janela atual
		AgregadoDiarioQueimadaRepository.ResumoAgregadoProjecao resumoAtual =
				agregadoRepository.calcularResumoJanela(tipo, codigoNormalizado, inicioJanela, fimJanela);

		long totalFocos = resumoAtual != null && resumoAtual.getTotalFocos() != null ? resumoAtual.getTotalFocos() : 0L;
		double mediaDiaria = diasDisponiveis > 0
				? arredondar(totalFocos / (double) diasDisponiveis, 2)
				: 0.0;

		// 2. Variação percentual em relação à janela anterior idêntica
		AgregadoDiarioQueimadaRepository.ResumoAgregadoProjecao resumoAnterior =
				agregadoRepository.calcularResumoJanela(tipo, codigoNormalizado, inicioAnterior, fimAnterior);
		long totalAnterior = resumoAnterior != null && resumoAnterior.getTotalFocos() != null ? resumoAnterior.getTotalFocos() : 0L;

		Double variacaoPercentual = null;
		boolean janelaAnteriorCompleta = contarDiasPublicados(inicioAnterior, fimAnterior, diasJanela) == diasJanela;
		if (janelaCompleta && janelaAnteriorCompleta && totalAnterior > 0) {
			double var = ((totalFocos - totalAnterior) / (double) totalAnterior) * 100.0;
			variacaoPercentual = arredondar(var, 2);
		}

		// 3. Médias ponderadas por soma/amostra (nunca média de médias)
		PainelQueimadasResponse.MediasAmbientais medias = calcularMediasAmbientais(resumoAtual);

		// 4. Área queimada mensal em hectares (MapBiomas)
		ResumoAreaMensal resumoArea = areaQueimadaService.consultarAreaNaJanela(tipo, codigoNormalizado, inicioJanela, fimJanela);
		PainelQueimadasResponse.AreaQueimadaResumo areaQueimada = resumoArea.isDisponivel()
				? PainelQueimadasResponse.AreaQueimadaResumo.disponivel(resumoArea.hectares(), resumoArea.inicio(), resumoArea.fim(), resumoArea.fonte())
				: PainelQueimadasResponse.AreaQueimadaResumo.indisponivel(resumoArea.motivoIndisponibilidade());

		// 5. Série diária
		List<AgregadoDiarioQueimada> serie = agregadoRepository
				.findByTipoTerritorioAndTerritorioIbgeAndDataReferenciaBetweenOrderByDataReferenciaDesc(
						tipo, codigoNormalizado, inicioJanela, fimJanela);
		List<PainelQueimadasResponse.PontoSerieDiaria> pontosSerie = mapearSerieDiaria(serie);

		// 6. Ranking de municípios
		List<PainelQueimadasResponse.RankingMunicipioItem> ranking = obterRankingMunicipios(tipo, codigoNormalizado,
				inicioJanela, fimJanela, totalFocos);

		String nomeTerritorio = obterNomeTerritorio(tipo, codigoNormalizado);

		return new PainelQueimadasResponse(
				new PainelQueimadasResponse.TerritorioInfo(tipo, codigoNormalizado, nomeTerritorio),
				new PainelQueimadasResponse.JanelaInfo(
						diasJanela, inicioJanela, fimJanela, diasDisponiveis, janelaCompleta),
				new PainelQueimadasResponse.AtualizacaoInfo(competencia, retrato.getAtualizadoEm(), desatualizado),
				new PainelQueimadasResponse.FocosResumo(totalFocos, mediaDiaria, variacaoPercentual),
				medias,
				areaQueimada,
				pontosSerie,
				ranking,
				PainelQueimadasResponse.MetodologiaInfo.padrao()
		);
	}

	private int contarDiasPublicados(LocalDate inicio, LocalDate fim, int fallbackSemRepository) {
		if (loteRepository == null) {
			return fallbackSemRepository;
		}
		Set<LocalDate> dias = new HashSet<>();
		List<LocalDate> diretas = loteRepository.buscarCompetenciasPublicadas(
				FONTE_INPE, StatusLoteQueimada.PUBLICADO, inicio, fim);
		if (diretas != null) {
			dias.addAll(diretas);
		}
		List<br.com.arqueatec.backend.domain.queimadas.LoteQueimada> lotes = loteRepository.buscarLotesPublicadosNoIntervalo(
				FONTE_INPE, StatusLoteQueimada.PUBLICADO, inicio, fim);
		if (lotes != null) {
			for (var lote : lotes) {
				LocalDate d = lote.getCompetenciaInicio().isBefore(inicio) ? inicio : lote.getCompetenciaInicio();
				LocalDate ate = lote.getCompetenciaFim().isAfter(fim) ? fim : lote.getCompetenciaFim();
				while (!d.isAfter(ate)) {
					dias.add(d);
					d = d.plusDays(1);
				}
			}
		}
		return dias.size();
	}

	/**
	 * Consulta agregada de focos para todos os estados na janela especificada.
	 */
	@Cacheable(value = QueimadasCacheConfig.CACHE_TERRITORIOS, key = "'estados:' + #janelaDias")
	@Transactional(readOnly = true)
	public TerritoriosQueimadasResponse consultarAgregadosEstados(int janelaDias) {
		return consultarAgregadosEstados(janelaDias, null, null);
	}

	@Cacheable(value = QueimadasCacheConfig.CACHE_TERRITORIOS, key = "'estados:' + #janelaDias + ':' + (#dataInicio != null ? #dataInicio : 'AUTO') + ':' + (#dataFim != null ? #dataFim : 'AUTO')")
	@Transactional(readOnly = true)
	public TerritoriosQueimadasResponse consultarAgregadosEstados(Integer janelaDias, LocalDate dataInicio, LocalDate dataFim) {
		RetratoQueimada retrato = obterRetratoValidoInpe();
		QueimadasRequestValidation.PeriodoConsulta periodo = QueimadasRequestValidation.resolverPeriodo(
				janelaDias, dataInicio, dataFim, retrato.getCompetencia());
		LocalDate fimJanela = periodo.fim();
		LocalDate inicioJanela = periodo.inicio();
		boolean desatualizado = calcularEstadoDesatualizado(retrato);

		List<AgregadoDiarioQueimadaRepository.RankingTerritorioProjecao> consolidado =
				agregadoRepository.consolidarEstadosNaJanela(inicioJanela, fimJanela);

		List<TerritoriosQueimadasResponse.ItemTerritorioAgregado> itens = new ArrayList<>();
		for (var proj : consolidado) {
			String ufId = proj.getTerritorioIbge();
			String nome = NOMES_ESTADOS.getOrDefault(ufId, "Estado " + ufId);
			itens.add(new TerritoriosQueimadasResponse.ItemTerritorioAgregado(ufId, nome, proj.getTotalFocos()));
		}

		return new TerritoriosQueimadasResponse(
				new TerritoriosQueimadasResponse.JanelaTerritoriosInfo(inicioJanela, fimJanela),
				itens,
				new TerritoriosQueimadasResponse.AtualizacaoTerritoriosInfo(retrato.getCompetencia(), desatualizado)
		);
	}

	/**
	 * Consulta agregada de focos para todos os municípios de um estado na janela.
	 */
	@Cacheable(value = QueimadasCacheConfig.CACHE_TERRITORIOS, key = "'municipios:' + #estadoId + ':' + #janelaDias")
	@Transactional(readOnly = true)
	public TerritoriosQueimadasResponse consultarAgregadosMunicipiosDeEstado(String estadoId, int janelaDias) {
		return consultarAgregadosMunicipiosDeEstado(estadoId, janelaDias, null, null);
	}

	@Cacheable(value = QueimadasCacheConfig.CACHE_TERRITORIOS, key = "'municipios:' + #estadoId + ':' + #janelaDias + ':' + (#dataInicio != null ? #dataInicio : 'AUTO') + ':' + (#dataFim != null ? #dataFim : 'AUTO')")
	@Transactional(readOnly = true)
	public TerritoriosQueimadasResponse consultarAgregadosMunicipiosDeEstado(String estadoId, Integer janelaDias,
			LocalDate dataInicio, LocalDate dataFim) {
		String estadoNormalizado = QueimadasRequestValidation.validarTerritorioId(TipoTerritorio.ESTADO, estadoId);
		RetratoQueimada retrato = obterRetratoValidoInpe();
		QueimadasRequestValidation.PeriodoConsulta periodo = QueimadasRequestValidation.resolverPeriodo(
				janelaDias, dataInicio, dataFim, retrato.getCompetencia());
		LocalDate fimJanela = periodo.fim();
		LocalDate inicioJanela = periodo.inicio();
		boolean desatualizado = calcularEstadoDesatualizado(retrato);

		List<AgregadoDiarioQueimadaRepository.RankingTerritorioProjecao> lista =
				agregadoRepository.buscarRankingMunicipios(estadoNormalizado, inicioJanela, fimJanela, PageRequest.of(0, 500));

		java.util.Map<String, String> nomes = carregarNomesMunicipios(
				lista.stream().map(AgregadoDiarioQueimadaRepository.RankingTerritorioProjecao::getTerritorioIbge).toList());

		List<TerritoriosQueimadasResponse.ItemTerritorioAgregado> itens = new ArrayList<>();
		for (var proj : lista) {
			String munId = proj.getTerritorioIbge();
			String nome = nomes.getOrDefault(munId, "Município " + munId);
			itens.add(new TerritoriosQueimadasResponse.ItemTerritorioAgregado(munId, nome, proj.getTotalFocos()));
		}

		return new TerritoriosQueimadasResponse(
				new TerritoriosQueimadasResponse.JanelaTerritoriosInfo(inicioJanela, fimJanela),
				itens,
				new TerritoriosQueimadasResponse.AtualizacaoTerritoriosInfo(retrato.getCompetencia(), desatualizado)
		);
	}

	private RetratoQueimada obterRetratoValidoInpe() {
		return retratoRepository.buscarPorFonteCodigoComLote(FONTE_INPE)
				.filter(r -> r.getLoteValido() != null && r.getCompetencia() != null)
				.orElseThrow(() -> new QueimadasDataUnavailableException(
						"Dados de queimadas temporariamente indisponíveis. Nenhum lote publicado encontrado."));
	}

	private boolean calcularEstadoDesatualizado(RetratoQueimada retrato) {
		if (retrato.getEstado() != EstadoRetratoQueimada.ATUAL) {
			return true;
		}
		if (retrato.getAtualizadoEm() != null) {
			return Duration.between(retrato.getAtualizadoEm(), Instant.now()).toHours() > 24;
		}
		return false;
	}

	private PainelQueimadasResponse.MediasAmbientais calcularMediasAmbientais(
			AgregadoDiarioQueimadaRepository.ResumoAgregadoProjecao resumo) {
		if (resumo == null) {
			return new PainelQueimadasResponse.MediasAmbientais(
					PainelQueimadasResponse.MetricaMedia.indisponivel("indice", "Sem dados no período"),
					PainelQueimadasResponse.MetricaMedia.indisponivel("MW", "Sem dados no período"),
					PainelQueimadasResponse.MetricaMedia.indisponivel("mm", "Sem dados no período"),
					PainelQueimadasResponse.MetricaMedia.indisponivel("dias", "Sem dados no período")
			);
		}

		return new PainelQueimadasResponse.MediasAmbientais(
				calcularMedia(resumo.getSomaRisco(), resumo.getAmostrasRisco(), "indice"),
				calcularMedia(resumo.getSomaFrp(), resumo.getAmostrasFrp(), "MW"),
				calcularMedia(resumo.getSomaPrecipitacao(), resumo.getAmostrasPrecipitacao(), "mm"),
				calcularMediaDias(resumo.getSomaDiasSemChuva(), resumo.getAmostrasDiasSemChuva(), "dias")
		);
	}

	private PainelQueimadasResponse.MetricaMedia calcularMedia(BigDecimal soma, Long amostras, String unidade) {
		if (amostras == null || amostras <= 0 || soma == null) {
			return PainelQueimadasResponse.MetricaMedia.indisponivel(unidade, "Sem dados no período");
		}
		double media = soma.doubleValue() / amostras;
		Double mediaArredondada = arredondar(Double.valueOf(media), 2);
		if (mediaArredondada == null) {
			return PainelQueimadasResponse.MetricaMedia.indisponivel(unidade, "Sem dados no período");
		}
		return PainelQueimadasResponse.MetricaMedia.disponivel(mediaArredondada, unidade, amostras);
	}

	private PainelQueimadasResponse.MetricaMedia calcularMediaDias(Long soma, Long amostras, String unidade) {
		if (amostras == null || amostras <= 0 || soma == null) {
			return PainelQueimadasResponse.MetricaMedia.indisponivel(unidade, "Sem dados no período");
		}
		double media = (double) soma / amostras;
		Double mediaArredondada = arredondar(Double.valueOf(media), 1);
		if (mediaArredondada == null) {
			return PainelQueimadasResponse.MetricaMedia.indisponivel(unidade, "Sem dados no período");
		}
		return PainelQueimadasResponse.MetricaMedia.disponivel(mediaArredondada, unidade, amostras);
	}

	private List<PainelQueimadasResponse.PontoSerieDiaria> mapearSerieDiaria(
			List<AgregadoDiarioQueimada> agregados) {
		List<PainelQueimadasResponse.PontoSerieDiaria> pontos = new ArrayList<>();
		for (var a : agregados) {
			Double mRisco = (a.getAmostrasRisco() > 0 && a.getSomaRisco() != null)
					? arredondar(a.getSomaRisco().doubleValue() / a.getAmostrasRisco(), 2)
					: null;
			Double mFrp = (a.getAmostrasFrp() > 0 && a.getSomaFrp() != null)
					? arredondar(a.getSomaFrp().doubleValue() / a.getAmostrasFrp(), 1)
					: null;
			Double mPrec = (a.getAmostrasPrecipitacao() > 0 && a.getSomaPrecipitacao() != null)
					? arredondar(a.getSomaPrecipitacao().doubleValue() / a.getAmostrasPrecipitacao(), 2)
					: null;
			Double mDias = (a.getAmostrasDiasSemChuva() > 0)
					? arredondar((double) a.getSomaDiasSemChuva() / a.getAmostrasDiasSemChuva(), 1)
					: null;

			pontos.add(new PainelQueimadasResponse.PontoSerieDiaria(
					a.getDataReferencia(),
					a.getFocos(),
					new PainelQueimadasResponse.MetricaSerie(mRisco, a.getAmostrasRisco()),
					new PainelQueimadasResponse.MetricaSerie(mFrp, a.getAmostrasFrp()),
					new PainelQueimadasResponse.MetricaSerie(mPrec, a.getAmostrasPrecipitacao()),
					new PainelQueimadasResponse.MetricaSerie(mDias, a.getAmostrasDiasSemChuva())
			));
		}
		return pontos;
	}

	private List<PainelQueimadasResponse.RankingMunicipioItem> obterRankingMunicipios(TipoTerritorio tipo,
			String territorioIbge, LocalDate inicio, LocalDate fim, long totalFocos) {
		if (tipo == TipoTerritorio.MUNICIPIO) {
			String nome = carregarNomeMunicipio(territorioIbge);
			return List.of(new PainelQueimadasResponse.RankingMunicipioItem(
					territorioIbge, nome, totalFocos));
		}

		String filtroEstado = (tipo == TipoTerritorio.ESTADO) ? territorioIbge : null;
		List<AgregadoDiarioQueimadaRepository.RankingTerritorioProjecao> ranking =
				agregadoRepository.buscarRankingMunicipios(filtroEstado, inicio, fim, PageRequest.of(0, 10));

		java.util.Map<String, String> nomes = carregarNomesMunicipios(
				ranking.stream().map(AgregadoDiarioQueimadaRepository.RankingTerritorioProjecao::getTerritorioIbge).toList());

		List<PainelQueimadasResponse.RankingMunicipioItem> itens = new ArrayList<>();
		for (var r : ranking) {
			String munId = r.getTerritorioIbge();
			String nome = nomes.getOrDefault(munId, "Município " + munId);
			itens.add(new PainelQueimadasResponse.RankingMunicipioItem(munId, nome, r.getTotalFocos()));
		}
		return itens;
	}

	private String obterNomeTerritorio(TipoTerritorio tipo, String codigo) {
		if (tipo == TipoTerritorio.BRASIL) {
			return "Brasil";
		}
		if (tipo == TipoTerritorio.ESTADO) {
			return NOMES_ESTADOS.getOrDefault(codigo, "Estado " + codigo);
		}
		return carregarNomeMunicipio(codigo);
	}

	private java.util.Map<String, String> carregarNomesMunicipios(List<String> ids) {
		java.util.Map<String, String> mapa = new java.util.HashMap<>();
		if (focoRepository != null && ids != null && !ids.isEmpty()) {
			try {
				focoRepository.buscarNomesMunicipios(ids).forEach(p -> {
					if (p.getId() != null && p.getNome() != null && !p.getNome().isBlank()) {
						mapa.put(p.getId(), formatarNomeMunicipio(p.getNome()));
					}
				});
			} catch (Exception ignored) {
			}
		}
		return mapa;
	}

	private String carregarNomeMunicipio(String codigo) {
		if (focoRepository != null && codigo != null && !codigo.isBlank()) {
			try {
				var nomes = focoRepository.buscarNomesMunicipios(List.of(codigo));
				if (!nomes.isEmpty() && nomes.get(0).getNome() != null && !nomes.get(0).getNome().isBlank()) {
					return formatarNomeMunicipio(nomes.get(0).getNome());
				}
			} catch (Exception ignored) {
			}
		}
		return "Município " + codigo;
	}

	private static String formatarNomeMunicipio(String nome) {
		if (nome == null || nome.isBlank()) return nome;
		String[] partes = nome.trim().toLowerCase(java.util.Locale.ROOT).split("\\s+");
		StringBuilder sb = new StringBuilder();
		for (int i = 0; i < partes.length; i++) {
			String p = partes[i];
			if (p.isEmpty()) continue;
			if (i > 0 && (p.equals("de") || p.equals("da") || p.equals("do") || p.equals("dos") || p.equals("das") || p.equals("e"))) {
				sb.append(p);
			} else {
				sb.append(Character.toUpperCase(p.charAt(0))).append(p.substring(1));
			}
			if (i < partes.length - 1) sb.append(" ");
		}
		return sb.toString();
	}

	private static double arredondar(double valor, int casas) {
		if (Double.isNaN(valor) || Double.isInfinite(valor)) {
			return 0.0;
		}
		return BigDecimal.valueOf(valor)
				.setScale(casas, RoundingMode.HALF_UP)
				.doubleValue();
	}

	private static Double arredondar(Double valor, int casas) {
		if (valor == null || valor.isNaN() || valor.isInfinite()) {
			return null;
		}
		return BigDecimal.valueOf(valor)
				.setScale(casas, RoundingMode.HALF_UP)
				.doubleValue();
	}
}
