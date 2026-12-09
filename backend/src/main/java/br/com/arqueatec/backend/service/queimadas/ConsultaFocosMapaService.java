package br.com.arqueatec.backend.service.queimadas;

import br.com.arqueatec.backend.config.QueimadasCacheConfig;
import br.com.arqueatec.backend.config.QueimadasProperties;
import br.com.arqueatec.backend.domain.queimadas.RetratoQueimada;
import br.com.arqueatec.backend.domain.queimadas.TipoTerritorio;
import br.com.arqueatec.backend.exception.QueimadasDataUnavailableException;
import br.com.arqueatec.backend.repository.queimadas.FocoQueimadaRepository;
import br.com.arqueatec.backend.repository.queimadas.FocosMapaQueries;
import br.com.arqueatec.backend.repository.queimadas.RetratoQueimadaRepository;
import br.com.arqueatec.backend.web.dto.queimadas.FocosGeoJsonResponse;
import br.com.arqueatec.backend.web.dto.queimadas.QueimadasRequestValidation;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;

/**
 * Serviço de consulta geoespacial de pontos e agrupamentos em grade para visualização no mapa.
 * Garante teto de até 2.000 features e preservação da contagem exata do recorte (AC-007).
 */
@Service
public class ConsultaFocosMapaService {
	private static final Logger log = LoggerFactory.getLogger(ConsultaFocosMapaService.class);
	private static final String FONTE_INPE = "INPE";
	private static final int LIMITE_PONTOS_INDIVIDUAIS = 2000;
	private static final int ZOOM_MINIMO_PONTOS_INDIVIDUAIS = 9;

	private final FocoQueimadaRepository focoRepository;
	private final FocosMapaQueries mapaQueries;
	private final RetratoQueimadaRepository retratoRepository;
	private final QueimadasProperties properties;

	public ConsultaFocosMapaService(FocoQueimadaRepository focoRepository,
			FocosMapaQueries mapaQueries,
			RetratoQueimadaRepository retratoRepository,
			QueimadasProperties properties) {
		this.focoRepository = Objects.requireNonNull(focoRepository, "focoRepository");
		this.mapaQueries = Objects.requireNonNull(mapaQueries, "mapaQueries");
		this.retratoRepository = Objects.requireNonNull(retratoRepository, "retratoRepository");
		this.properties = Objects.requireNonNull(properties, "properties");
	}

	/**
	 * Consulta pontos ou agrupamentos de focos contidos na bounding box e janela temporal.
	 */
	@Cacheable(value = QueimadasCacheConfig.CACHE_FOCOS, key = "'focos:' + (#estadoId != null ? #estadoId : 'BR') + ':' + (#janelaDias != null ? #janelaDias : 30) + ':' + (#zoom != null ? #zoom : 7) + ':' + (#bboxStr != null ? #bboxStr : 'ALL')")
	@Transactional(readOnly = true)
	public FocosGeoJsonResponse consultarFocos(String estadoId, Integer janelaDias, Integer zoom, String bboxStr) {
		return consultarFocos(estadoId, janelaDias, null, null, zoom, bboxStr);
	}

	@Cacheable(value = QueimadasCacheConfig.CACHE_FOCOS, key = "'focos:' + (#estadoId != null ? #estadoId : 'BR') + ':' + (#janelaDias != null ? #janelaDias : 30) + ':' + (#dataInicio != null ? #dataInicio : 'AUTO') + ':' + (#dataFim != null ? #dataFim : 'AUTO') + ':' + (#zoom != null ? #zoom : 7) + ':' + (#bboxStr != null ? #bboxStr : 'ALL')")
	@Transactional(readOnly = true)
	public FocosGeoJsonResponse consultarFocos(String estadoId, Integer janelaDias, LocalDate dataInicio,
			LocalDate dataFim, Integer zoom, String bboxStr) {
		int nivelZoom = QueimadasRequestValidation.validarZoom(zoom);
		QueimadasRequestValidation.BoundingBox bbox = QueimadasRequestValidation.validarBbox(bboxStr);

		String estadoNormalizado = (estadoId != null && !estadoId.isBlank())
				? QueimadasRequestValidation.validarTerritorioId(TipoTerritorio.ESTADO, estadoId)
				: null;

		RetratoQueimada retrato = retratoRepository.buscarPorFonteCodigoComLote(FONTE_INPE)
				.filter(r -> r.getLoteValido() != null && r.getCompetencia() != null)
				.orElseThrow(() -> new QueimadasDataUnavailableException("Dados de focos temporariamente indisponíveis"));

		QueimadasRequestValidation.PeriodoConsulta periodo = QueimadasRequestValidation.resolverPeriodo(
				janelaDias, dataInicio, dataFim, retrato.getCompetencia());
		var fim = periodo.fim().plusDays(1).atStartOfDay(ZoneOffset.UTC).toInstant();
		var inicio = periodo.inicio().atStartOfDay(ZoneOffset.UTC).toInstant();

		// 1. Contagem exata no recorte do bbox
		long totalFocos = focoRepository.contarFocosNoBbox(
				bbox.minLat(), bbox.maxLat(),
				bbox.minLon(), bbox.maxLon(),
				inicio, fim, estadoNormalizado);

		List<FocosGeoJsonResponse.FeatureItem> features = new ArrayList<>();
		boolean agrupado;

		int maxFeatures = Math.min(LIMITE_PONTOS_INDIVIDUAIS, properties.limits().maxPoints());

		// 2. Retorna pontos individuais se a quantidade couber no limite e o zoom for detalhado
		if (totalFocos <= maxFeatures && nivelZoom >= ZOOM_MINIMO_PONTOS_INDIVIDUAIS) {
			agrupado = false;
			var pontos = focoRepository.buscarPontosNoBbox(
					bbox.minLat(), bbox.maxLat(),
					bbox.minLon(), bbox.maxLon(),
					inicio, fim, estadoNormalizado,
					PageRequest.of(0, maxFeatures));

			for (var p : pontos) {
				features.add(FocosGeoJsonResponse.FeatureItem.dePonto(
						p.getLongitude(), p.getLatitude(),
						p.getId(), p.getIdOrigem(),
						p.getSatelite(), p.getDeteccaoGmt(),
						p.getMunicipioIbge(), p.getEstadoIbge()
				));
			}
		} else {
			// 3. Retorna células de grade agregadas
			agrupado = true;
			double tamanhoGrade = calcularTamanhoGrade(nivelZoom);
			var celulas = mapaQueries.agruparEmGrade(
					bbox.minLat(), bbox.maxLat(),
					bbox.minLon(), bbox.maxLon(),
					inicio, fim, estadoNormalizado,
					tamanhoGrade, maxFeatures);

			for (var c : celulas) {
				features.add(FocosGeoJsonResponse.FeatureItem.deAgrupamento(
						c.longitude(), c.latitude(), c.quantidade()
				));
			}
		}

		return new FocosGeoJsonResponse(
				FocosGeoJsonResponse.TIPO_COLLECTION,
				totalFocos,
				agrupado,
				features
		);
	}

	public static double calcularTamanhoGrade(int zoom) {
		if (zoom <= 3) return 1.5;
		if (zoom <= 5) return 0.8;
		if (zoom <= 7) return 0.3;
		if (zoom <= 9) return 0.1;
		if (zoom <= 11) return 0.04;
		return 0.015;
	}
}
