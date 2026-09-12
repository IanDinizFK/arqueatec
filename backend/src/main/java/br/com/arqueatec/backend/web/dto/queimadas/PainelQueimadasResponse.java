package br.com.arqueatec.backend.web.dto.queimadas;

import br.com.arqueatec.backend.domain.queimadas.TipoTerritorio;

import com.fasterxml.jackson.annotation.JsonProperty;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

/** Contrato de resposta do painel territorial analítico de queimadas (AC-005). */
public record PainelQueimadasResponse(
		TerritorioInfo territorio,
		JanelaInfo janela,
		AtualizacaoInfo atualizacao,
		FocosResumo focos,
		@JsonProperty("medias")
		MediasAmbientais medias,
		AreaQueimadaResumo areaQueimada,
		List<PontoSerieDiaria> serieDiaria,
		List<RankingMunicipioItem> rankingMunicipios,
		MetodologiaInfo metodologia
) {
	@JsonProperty("mediasAmbientais")
	public MediasAmbientais mediasAmbientais() {
		return medias;
	}

	public record TerritorioInfo(
			TipoTerritorio tipo,
			String id,
			String nome
	) {
	}

	public record JanelaInfo(
			int dias,
			LocalDate inicio,
			LocalDate fim,
			int diasDisponiveis,
			boolean completa
	) {
		public JanelaInfo(int dias, LocalDate inicio, LocalDate fim) {
			this(dias, inicio, fim, dias, true);
		}
	}

	public record AtualizacaoInfo(
			LocalDate competencia,
			Instant coletadoEm,
			boolean desatualizado
	) {
		@JsonProperty("data")
		public String getData() {
			return competencia != null ? competencia.toString() : null;
		}
	}

	public record FocosResumo(
			long total,
			double mediaDiaria,
			Double variacaoPercentual
	) {
	}

	public record MediasAmbientais(
			MetricaMedia riscoFogo,
			MetricaMedia frp,
			MetricaMedia precipitacao,
			MetricaMedia diasSemChuva
	) {
	}

	public record MetricaMedia(
			Double valor,
			String unidade,
			long amostras,
			String motivoIndisponibilidade
	) {
		public static MetricaMedia disponivel(Double valor, String unidade, long amostras) {
			return new MetricaMedia(valor, unidade, amostras, null);
		}

		public static MetricaMedia indisponivel(String unidade, String motivo) {
			return new MetricaMedia(null, unidade, 0, motivo);
		}
	}

	public record AreaQueimadaResumo(
			BigDecimal hectares,
			LocalDate inicio,
			LocalDate fim,
			String fonte,
			String motivoIndisponibilidade
	) {
		public static AreaQueimadaResumo disponivel(BigDecimal hectares, LocalDate inicio, LocalDate fim, String fonte) {
			return new AreaQueimadaResumo(hectares, inicio, fim, fonte, null);
		}

		public static AreaQueimadaResumo indisponivel(String motivo) {
			return new AreaQueimadaResumo(null, null, null, "MapBiomas", motivo);
		}
	}

	public record PontoSerieDiaria(
			LocalDate data,
			long focos,
			MetricaSerie riscoFogo,
			MetricaSerie frp,
			MetricaSerie precipitacao,
			MetricaSerie diasSemChuva
	) {
	}

	public record MetricaSerie(
			Double valor,
			long amostras
	) {
	}

	public record RankingMunicipioItem(
			String id,
			String nome,
			long focos
	) {
	}

	public record MetodologiaInfo(
			String focos,
			String deduplicacao,
			String area
	) {
		public static MetodologiaInfo padrao() {
			return new MetodologiaInfo("INPE", "dedup-v1-exata", "MapBiomas");
		}
	}
}
