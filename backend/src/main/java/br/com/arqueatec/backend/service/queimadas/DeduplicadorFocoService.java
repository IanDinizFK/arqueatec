package br.com.arqueatec.backend.service.queimadas;

import br.com.arqueatec.backend.repository.queimadas.FocoQueimadaRepository;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collection;
import java.util.HexFormat;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Objects;
import java.util.Set;

/** Implementação da regra metodológica dedup-v1-exata para focos de queimadas. */
@Service
public class DeduplicadorFocoService {
	private static final int TAMANHO_LOTE_CONSULTA = 1000;
	private final FocoQueimadaRepository focoRepository;

	public DeduplicadorFocoService(FocoQueimadaRepository focoRepository) {
		this.focoRepository = Objects.requireNonNull(focoRepository, "focoRepository");
	}

	/**
	 * Produz a chave de deduplicação canônica SHA-256 conforme a regra dedup-v1-exata:
	 * 1. Havendo UUID/idOrigem, usa sha256(fonte + '|' + idOrigem);
	 * 2. Sem UUID, usa a chave natural exata sha256(fonte + '|' + municipio_id + '|' + lat + '|' + lon + '|' + data_gmt).
	 */
	public String calcularChaveDeduplicacao(String codigoFonte, String idOrigem, String municipioIbge,
			BigDecimal latitude, BigDecimal longitude, Instant deteccaoGmt) {
		String fonte = Objects.requireNonNull(codigoFonte, "codigoFonte").trim().toUpperCase(Locale.ROOT);
		String textoCanonico;

		if (idOrigem != null && !idOrigem.trim().isEmpty()) {
			textoCanonico = fonte + "|" + idOrigem.trim().toLowerCase(Locale.ROOT);
		} else {
			Objects.requireNonNull(municipioIbge, "municipioIbge");
			Objects.requireNonNull(latitude, "latitude");
			Objects.requireNonNull(longitude, "longitude");
			Objects.requireNonNull(deteccaoGmt, "deteccaoGmt");
			textoCanonico = fonte + "|" + municipioIbge.trim() + "|" + latitude.toPlainString()
					+ "|" + longitude.toPlainString() + "|" + deteccaoGmt.toString();
		}

		return sha256(textoCanonico);
	}

	/**
	 * Deduplica uma coleção de focos normalizados contra o lote em processamento e
	 * contra os registros já persistidos no banco de dados.
	 */
	public ResultadoDeduplicacao deduplicar(List<FocoNormalizado> focosRecebidos) {
		Objects.requireNonNull(focosRecebidos, "focosRecebidos");
		if (focosRecebidos.isEmpty()) {
			return new ResultadoDeduplicacao(List.of(), 0, 0, 0);
		}

		// 1. Deduplicação interna no próprio lote recebido (mantém o primeiro)
		Set<String> chavesVistasNoLote = new HashSet<>();
		List<FocoNormalizado> unicosNoLote = new ArrayList<>();
		long duplicadosNoLote = 0;

		for (FocoNormalizado foco : focosRecebidos) {
			if (chavesVistasNoLote.add(foco.chaveDeduplicacao())) {
				unicosNoLote.add(foco);
			} else {
				duplicadosNoLote++;
			}
		}

		// 2. Consulta em lotes no banco de dados para verificar chaves já persistidas
		Set<String> chavesExistentesNoBanco = consultarChavesExistentesEmLotes(chavesVistasNoLote);

		// 3. Filtrar somente os focos que não existem no banco
		List<FocoNormalizado> aceitos = new ArrayList<>();
		long duplicadosNoBanco = 0;

		for (FocoNormalizado foco : unicosNoLote) {
			if (!chavesExistentesNoBanco.contains(foco.chaveDeduplicacao())) {
				aceitos.add(foco);
			} else {
				duplicadosNoBanco++;
			}
		}

		long totalDeduplicados = duplicadosNoLote + duplicadosNoBanco;
		return new ResultadoDeduplicacao(aceitos, focosRecebidos.size(), aceitos.size(), totalDeduplicados);
	}

	private Set<String> consultarChavesExistentesEmLotes(Set<String> todasChaves) {
		Set<String> existentes = new HashSet<>();
		List<String> listaChaves = new ArrayList<>(todasChaves);

		for (int i = 0; i < listaChaves.size(); i += TAMANHO_LOTE_CONSULTA) {
			int fim = Math.min(i + TAMANHO_LOTE_CONSULTA, listaChaves.size());
			List<String> pedaco = listaChaves.subList(i, fim);
			existentes.addAll(focoRepository.buscarChavesExistentes(pedaco));
		}

		return existentes;
	}

	private static String sha256(String entrada) {
		try {
			MessageDigest digest = MessageDigest.getInstance("SHA-256");
			byte[] hashBytes = digest.digest(entrada.getBytes(StandardCharsets.UTF_8));
			return HexFormat.of().formatHex(hashBytes);
		} catch (NoSuchAlgorithmException e) {
			throw new IllegalStateException("Algoritmo SHA-256 não disponível no runtime", e);
		}
	}
}
