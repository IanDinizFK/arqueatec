package br.com.arqueatec.backend.service.queimadas;

import br.com.arqueatec.backend.domain.queimadas.AgregadoDiarioQueimada;
import br.com.arqueatec.backend.domain.queimadas.LoteQueimada;
import br.com.arqueatec.backend.domain.queimadas.TipoTerritorio;
import br.com.arqueatec.backend.repository.queimadas.AgregacaoQueimadaQueries;
import br.com.arqueatec.backend.repository.queimadas.AgregadoDiarioQueimadaRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

/** Serviço de cálculo e consolidação territorial incremental de agregados diários. */
@Service
public class AgregacaoQueimadaService {
	private static final Logger log = LoggerFactory.getLogger(AgregacaoQueimadaService.class);

	private final AgregacaoQueimadaQueries queries;
	private final AgregadoDiarioQueimadaRepository agregadoRepository;

	public AgregacaoQueimadaService(AgregacaoQueimadaQueries queries,
			AgregadoDiarioQueimadaRepository agregadoRepository) {
		this.queries = Objects.requireNonNull(queries, "queries");
		this.agregadoRepository = Objects.requireNonNull(agregadoRepository, "agregadoRepository");
	}

	/**
	 * Extrai os dias afetados a partir de um conjunto de focos e recalcula apenas
	 * essas datas para Brasil, estados e municípios.
	 */
	@Transactional
	public int recalcularParaFocos(Collection<FocoNormalizado> focos, LoteQueimada lote, Long autorId) {
		Objects.requireNonNull(focos, "focos");
		if (focos.isEmpty()) {
			return 0;
		}

		Set<LocalDate> diasAfetados = focos.stream()
				.map(f -> LocalDate.ofInstant(f.deteccaoGmt(), ZoneOffset.UTC))
				.collect(Collectors.toSet());

		return recalcularAgregadosParaDias(diasAfetados, lote, autorId);
	}

	/**
	 * Recalcula de forma incremental os agregados territoriais diários somente para os dias afetados.
	 */
	@Transactional
	public int recalcularAgregadosParaDias(Set<LocalDate> datasAfetadas, LoteQueimada lote, Long autorId) {
		Objects.requireNonNull(datasAfetadas, "datasAfetadas");
		Objects.requireNonNull(lote, "lote");

		int totalProcessado = 0;

		for (LocalDate dia : datasAfetadas) {
			Instant inicioGmt = dia.atStartOfDay(ZoneOffset.UTC).toInstant();
			Instant fimGmt = dia.plusDays(1).atStartOfDay(ZoneOffset.UTC).toInstant();

			List<AgregadoDiarioQueimada> agregadosDia = new ArrayList<>();

			// 1. Municípios
			List<AgregacaoQueimadaQueries.MetricasFocosAgregadas> municipios =
					queries.agregarMunicipiosNoIntervalo(inicioGmt, fimGmt);
			for (var m : municipios) {
				agregadosDia.add(upsertAgregado(lote, TipoTerritorio.MUNICIPIO, m.territorioIbge(), dia, m, autorId));
			}

			// 2. Estados
			List<AgregacaoQueimadaQueries.MetricasFocosAgregadas> estados =
					queries.agregarEstadosNoIntervalo(inicioGmt, fimGmt);
			for (var e : estados) {
				agregadosDia.add(upsertAgregado(lote, TipoTerritorio.ESTADO, e.territorioIbge(), dia, e, autorId));
			}

			// 3. Brasil
			AgregacaoQueimadaQueries.MetricasFocosAgregadas brasil =
					queries.agregarBrasilNoIntervalo(inicioGmt, fimGmt);
			agregadosDia.add(upsertAgregado(lote, TipoTerritorio.BRASIL, "BR", dia, brasil, autorId));

			agregadoRepository.saveAll(agregadosDia);
			totalProcessado += agregadosDia.size();

			log.info("Agregação recalculada para dia={}: municipios={}, estados={}, brasil={}",
					dia, municipios.size(), estados.size(), brasil.focos());
		}

		return totalProcessado;
	}

	private AgregadoDiarioQueimada upsertAgregado(LoteQueimada lote, TipoTerritorio tipo, String codigoIbge,
			LocalDate dia, AgregacaoQueimadaQueries.MetricasFocosAgregadas m, Long autorId) {
		return agregadoRepository.findByTipoTerritorioAndTerritorioIbgeAndDataReferencia(tipo, codigoIbge, dia)
				.map(existente -> {
					existente.atualizarAgregados(lote, m.focos(), m.somaRisco(), m.amostrasRisco(),
							m.somaFrp(), m.amostrasFrp(), m.somaPrecipitacao(), m.amostrasPrecipitacao(),
							m.somaDiasSemChuva(), m.amostrasDiasSemChuva(), autorId);
					return existente;
				})
				.orElseGet(() -> AgregadoDiarioQueimada.criar(lote, tipo, codigoIbge, dia,
						m.focos(), m.somaRisco(), m.amostrasRisco(), m.somaFrp(), m.amostrasFrp(),
						m.somaPrecipitacao(), m.amostrasPrecipitacao(), m.somaDiasSemChuva(),
						m.amostrasDiasSemChuva(), autorId));
	}
}
