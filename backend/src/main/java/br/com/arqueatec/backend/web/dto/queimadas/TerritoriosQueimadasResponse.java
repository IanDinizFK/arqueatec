package br.com.arqueatec.backend.web.dto.queimadas;

import java.time.LocalDate;
import java.util.List;

/** Resposta de agregados de focos para recortes territoriais (estados ou municípios de um estado). */
public record TerritoriosQueimadasResponse(
		JanelaTerritoriosInfo janela,
		List<ItemTerritorioAgregado> itens,
		AtualizacaoTerritoriosInfo atualizacao
) {
	public record JanelaTerritoriosInfo(
			LocalDate inicio,
			LocalDate fim
	) {
	}

	public record ItemTerritorioAgregado(
			String id,
			String nome,
			long focos
	) {
	}

	public record AtualizacaoTerritoriosInfo(
			LocalDate competencia,
			boolean desatualizado
	) {
	}
}
