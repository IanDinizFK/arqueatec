package br.com.arqueatec.backend.service.queimadas;

import br.com.arqueatec.backend.domain.queimadas.FocoQueimada;
import br.com.arqueatec.backend.domain.queimadas.FonteQueimada;
import br.com.arqueatec.backend.domain.queimadas.LoteQueimada;
import br.com.arqueatec.backend.domain.queimadas.RetratoQueimada;
import br.com.arqueatec.backend.domain.queimadas.StatusLoteQueimada;
import br.com.arqueatec.backend.repository.queimadas.FocoQueimadaRepository;
import br.com.arqueatec.backend.repository.queimadas.LoteQueimadaRepository;
import br.com.arqueatec.backend.repository.queimadas.RetratoQueimadaRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;
import java.util.Optional;

/** Gerencia a publicação transacional e atômica de lotes de dados e ponteiros de retrato. */
@Service
public class PublicacaoLoteQueimadaService {
	private static final Logger log = LoggerFactory.getLogger(PublicacaoLoteQueimadaService.class);
	private static final int TAMANHO_LOTE_INSERCAO = 500;

	private final LoteQueimadaRepository loteRepository;
	private final RetratoQueimadaRepository retratoRepository;
	private final FocoQueimadaRepository focoRepository;
	private final DeduplicadorFocoService deduplicador;
	private final AgregacaoQueimadaService agregacaoService;

	@org.springframework.beans.factory.annotation.Autowired
	public PublicacaoLoteQueimadaService(LoteQueimadaRepository loteRepository,
			RetratoQueimadaRepository retratoRepository, FocoQueimadaRepository focoRepository,
			DeduplicadorFocoService deduplicador, AgregacaoQueimadaService agregacaoService) {
		this.loteRepository = Objects.requireNonNull(loteRepository, "loteRepository");
		this.retratoRepository = Objects.requireNonNull(retratoRepository, "retratoRepository");
		this.focoRepository = Objects.requireNonNull(focoRepository, "focoRepository");
		this.deduplicador = Objects.requireNonNull(deduplicador, "deduplicador");
		this.agregacaoService = agregacaoService;
	}

	public PublicacaoLoteQueimadaService(LoteQueimadaRepository loteRepository,
			RetratoQueimadaRepository retratoRepository, FocoQueimadaRepository focoRepository,
			DeduplicadorFocoService deduplicador) {
		this(loteRepository, retratoRepository, focoRepository, deduplicador, null);
	}

	/**
	 * Verifica idempotência: informa se o lote com este hash já foi publicado com sucesso.
	 */
	@Transactional(readOnly = true)
	public Optional<ResultadoColetaQueimada> verificarSeJaPublicado(String codigoFonte, String hashConteudo,
			LocalDate competencia) {
		if (codigoFonte == null || hashConteudo == null) {
			return Optional.empty();
		}
		return loteRepository.buscarPorFonteCodigoEHash(codigoFonte, hashConteudo)
				.filter(lote -> lote.getStatus() == StatusLoteQueimada.PUBLICADO)
				.map(lote -> ResultadoColetaQueimada.ignoradoIdempotente(lote.getId(), codigoFonte, competencia));
	}

	/**
	 * Publica um lote de focos de forma atômica e transacional:
	 * 1. Registra lote em processamento;
	 * 2. Aplica deduplicação exata;
	 * 3. Persiste os novos focos aceitos;
	 * 4. Atualiza contagens e publica o lote;
	 * 5. Atualiza o ponteiro do retrato para o novo lote válido.
	 * Qualquer exceção reverte integralmente a transação, mantendo o retrato anterior intacto.
	 */
	@Transactional(rollbackFor = Exception.class)
	public ResultadoColetaQueimada publicarLoteFocos(FonteQueimada fonte, LocalDate competencia,
			String versaoSchema, String hashConteudo, List<FocoNormalizado> focos,
			Instant inicioExecucao, Long autorId) {
		return publicarLoteFocos(fonte, competencia, competencia, versaoSchema, hashConteudo, focos, inicioExecucao, autorId);
	}

	/**
	 * Publica um lote de focos abrangendo um intervalo de competência (ex: lote mensal ou multi-dia).
	 */
	@Transactional(rollbackFor = Exception.class)
	public ResultadoColetaQueimada publicarLoteFocos(FonteQueimada fonte, LocalDate competenciaInicio,
			LocalDate competenciaFim, String versaoSchema, String hashConteudo, List<FocoNormalizado> focos,
			Instant inicioExecucao, Long autorId) {
		Objects.requireNonNull(fonte, "fonte");
		Objects.requireNonNull(competenciaInicio, "competenciaInicio");
		Objects.requireNonNull(competenciaFim, "competenciaFim");
		Objects.requireNonNull(hashConteudo, "hashConteudo");
		Objects.requireNonNull(focos, "focos");
		Instant inicio = inicioExecucao != null ? inicioExecucao : Instant.now();

		// Idempotência
		Optional<ResultadoColetaQueimada> existente = verificarSeJaPublicado(fonte.getCodigo(), hashConteudo,
				competenciaFim);
		if (existente.isPresent()) {
			log.info("Lote com hash já publicado anteriormente para fonte={}. Ignorando duplicata.", fonte.getCodigo());
			return existente.get();
		}

		// 1. Inicia o lote
		LoteQueimada lote = LoteQueimada.iniciar(fonte, competenciaInicio, competenciaFim, versaoSchema, inicio, autorId);
		lote.registrarHashConteudo(hashConteudo);
		lote = loteRepository.save(lote);

		// 2. Deduplicação
		ResultadoDeduplicacao resultadoDedup = deduplicador.deduplicar(focos);

		// 3. Persistência dos focos aceitos
		final LoteQueimada loteVinculado = lote;
		List<FocoQueimada> entidades = resultadoDedup.focosAceitos().stream()
				.map(f -> f.paraEntidade(loteVinculado, autorId))
				.toList();
		salvarFocosEmLotes(entidades);
		focoRepository.flush();

		// 3.1 Recalculo incremental de agregados territoriais apenas para dias afetados
		if (agregacaoService != null && !resultadoDedup.focosAceitos().isEmpty()) {
			agregacaoService.recalcularParaFocos(resultadoDedup.focosAceitos(), lote, autorId);
		}

		// 4. Publicação do lote
		Instant agora = Instant.now();
		lote.registrarContagens(resultadoDedup.totalRecebidos(), resultadoDedup.totalAceitos(),
				resultadoDedup.totalDeduplicados(), 0);
		lote.publicar(agora, autorId);
		lote = loteRepository.save(lote);

		// 5. Atualização atômica do retrato operacional
		RetratoQueimada retrato = retratoRepository.findByFonteId(fonte.getId())
				.orElseGet(() -> RetratoQueimada.criar(fonte, inicio, autorId));
		if (retrato.getCompetencia() == null || !competenciaFim.isBefore(retrato.getCompetencia())) {
			retrato.publicar(lote, competenciaFim, agora, autorId);
			retratoRepository.save(retrato);
		}

		log.info("Lote publicado com sucesso: loteId={}, fonte={}, recebidos={}, aceitos={}, dedup={}",
				lote.getId(), fonte.getCodigo(), resultadoDedup.totalRecebidos(),
				resultadoDedup.totalAceitos(), resultadoDedup.totalDeduplicados());

		return ResultadoColetaQueimada.sucesso(lote.getId(), fonte.getCodigo(), competenciaFim,
				resultadoDedup.totalRecebidos(), resultadoDedup.totalAceitos(),
				resultadoDedup.totalDeduplicados());
	}

	/**
	 * Registra a falha de uma coleta em transação isolada, atualizando o histórico
	 * e o código de erro no retrato sem perder o último lote válido publicado.
	 */
	@Transactional(propagation = Propagation.REQUIRES_NEW)
	public ResultadoColetaQueimada registrarFalhaColeta(FonteQueimada fonte, LocalDate competencia,
			String versaoSchema, String codigoErro, String erroResumido, Instant inicioExecucao, Long autorId) {
		return registrarFalhaColeta(fonte, competencia, competencia, versaoSchema, codigoErro, erroResumido, inicioExecucao, autorId);
	}

	/**
	 * Registra a falha de uma coleta com intervalo de competência.
	 */
	@Transactional(propagation = Propagation.REQUIRES_NEW)
	public ResultadoColetaQueimada registrarFalhaColeta(FonteQueimada fonte, LocalDate competenciaInicio,
			LocalDate competenciaFim, String versaoSchema, String codigoErro, String erroResumido, Instant inicioExecucao, Long autorId) {
		Objects.requireNonNull(fonte, "fonte");
		LocalDate dataCompInicio = competenciaInicio != null ? competenciaInicio : LocalDate.now();
		LocalDate dataCompFim = competenciaFim != null ? competenciaFim : dataCompInicio;
		Instant inicio = inicioExecucao != null ? inicioExecucao : Instant.now();
		Instant agora = Instant.now();

		LoteQueimada lote = LoteQueimada.iniciar(fonte, dataCompInicio, dataCompFim,
				versaoSchema != null ? versaoSchema : "desconhecido", inicio, autorId);
		lote.rejeitar(agora, codigoErro, erroResumido, autorId);
		lote = loteRepository.save(lote);

		RetratoQueimada retrato = retratoRepository.findByFonteId(fonte.getId())
				.orElseGet(() -> RetratoQueimada.criar(fonte, inicio, autorId));
		boolean tentativaAtualOuFutura = retrato.getCompetencia() == null
				|| !dataCompFim.isBefore(retrato.getCompetencia());
		if (tentativaAtualOuFutura) {
			if (retrato.isAtual()) {
				retrato.marcarDesatualizado(autorId);
			}
			retrato.registrarFalha(agora, codigoErro, autorId);
			retratoRepository.save(retrato);
		}

		log.warn("Falha na coleta de queimadas registrada: loteId={}, fonte={}, erro={}: {}",
				lote.getId(), fonte.getCodigo(), codigoErro, erroResumido);

		return ResultadoColetaQueimada.rejeitado(lote.getId(), fonte.getCodigo(), dataCompFim,
				0, 0, codigoErro, erroResumido);
	}

	private void salvarFocosEmLotes(List<FocoQueimada> entidades) {
		for (int i = 0; i < entidades.size(); i += TAMANHO_LOTE_INSERCAO) {
			int fim = Math.min(i + TAMANHO_LOTE_INSERCAO, entidades.size());
			focoRepository.saveAll(entidades.subList(i, fim));
		}
	}
}
