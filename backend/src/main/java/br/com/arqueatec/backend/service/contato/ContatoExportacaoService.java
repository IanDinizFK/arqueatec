package br.com.arqueatec.backend.service.contato;

import br.com.arqueatec.backend.domain.auditoria.AcaoAuditoria;
import br.com.arqueatec.backend.domain.auditoria.ResultadoAuditoria;
import br.com.arqueatec.backend.domain.contato.ConsentimentoContato;
import br.com.arqueatec.backend.domain.contato.ContatoExportacao;
import br.com.arqueatec.backend.domain.contato.ProdutoContato;
import br.com.arqueatec.backend.domain.contato.SolicitacaoContato;
import br.com.arqueatec.backend.exception.ContatoExportacaoLimiteException;
import br.com.arqueatec.backend.observability.OperationalMetrics;
import br.com.arqueatec.backend.repository.ContatoExportacaoRepository;
import br.com.arqueatec.backend.repository.SolicitacaoContatoRepository;
import br.com.arqueatec.backend.service.AuditoriaService;
import org.apache.commons.csv.CSVFormat;
import org.apache.commons.csv.CSVPrinter;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

import java.io.BufferedWriter;
import java.io.IOException;
import java.io.OutputStream;
import java.io.OutputStreamWriter;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Iterator;
import java.util.List;
import java.util.Objects;
import java.util.stream.Collectors;
import java.util.stream.Stream;

/** Exportação CSV auditável de contatos: limita, registra e audita antes de transmitir em streaming. */
@Service
public class ContatoExportacaoService {
	public static final int LIMITE_LINHAS = 5000;
	static final int TAMANHO_LOTE = 500;
	static final String[] CABECALHO = {"Protocolo", "Recebido em", "Nome", "Sobrenome", "Localização", "E-mail",
			"Telefone", "Perfil", "Motivo", "Produtos", "Mensagem", "Estado do atendimento", "Estado do e-mail",
			"Versão do aviso", "Consentimento em", "Retenção até"};

	private static final Logger log = LoggerFactory.getLogger(ContatoExportacaoService.class);
	private static final ZoneId FUSO = ZoneId.of("America/Sao_Paulo");
	private static final DateTimeFormatter DATA_HORA = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm").withZone(FUSO);
	private static final CSVFormat FORMATO = CSVFormat.DEFAULT.builder().setDelimiter(';').setRecordSeparator("\r\n").get();

	private final SolicitacaoContatoRepository contatoRepository;
	private final ContatoExportacaoRepository exportacaoRepository;
	private final AuditoriaService auditoriaService;
	private final OperationalMetrics metrics;
	private final Clock clock;
	private final TransactionTemplate leitura;

	public ContatoExportacaoService(SolicitacaoContatoRepository contatoRepository,
			ContatoExportacaoRepository exportacaoRepository, AuditoriaService auditoriaService,
			OperationalMetrics metrics, Clock clock, PlatformTransactionManager transactionManager) {
		this.contatoRepository = contatoRepository;
		this.exportacaoRepository = exportacaoRepository;
		this.auditoriaService = auditoriaService;
		this.metrics = metrics;
		this.clock = clock;
		this.leitura = new TransactionTemplate(transactionManager);
		this.leitura.setReadOnly(true);
	}

	/** Conta, rejeita acima do limite e grava exportação + auditoria; deve concluir antes do primeiro byte do corpo. */
	@Transactional
	public ContatoExportacaoPreparada preparar(FiltroContato filtro, Long autorId) {
		Objects.requireNonNull(filtro, "filtro");
		Objects.requireNonNull(autorId, "autorId");
		// Fixa a janela no instante da exportação: contagem auditada e linhas enviadas usam o mesmo filtro
		// (review N-028-1). `fim` é exclusivo.
		Instant corte = clock.instant();
		Instant fimFixo = filtro.fim() == null || filtro.fim().isAfter(corte) ? corte : filtro.fim();
		FiltroContato filtroFixo = filtro.comFim(fimFixo);
		long total = contatoRepository.contarAdmin(filtroFixo.status(), filtroFixo.emailStatus(), filtroFixo.motivo(),
				filtroFixo.perfil(), filtroFixo.inicio(), filtroFixo.fim());
		if (total > LIMITE_LINHAS) {
			metrics.contactExportLimit();
			log.warn("Exportação de contatos recusada por limite: encontrados={} limite={}", total, LIMITE_LINHAS);
			throw new ContatoExportacaoLimiteException(LIMITE_LINHAS, total);
		}
		Instant agora = clock.instant();
		ContatoExportacao exportacao = exportacaoRepository.save(
				ContatoExportacao.registrar(autorId, filtro.valoresInformados(), (int) total, agora));
		auditoriaService.registrar(autorId, "contato_exportacao", exportacao.getId(), AcaoAuditoria.EXPORTAR,
				ResultadoAuditoria.SUCESSO, filtro.nomesInformados());
		String arquivo = "contatos-" + agora.atZone(FUSO).toLocalDate() + ".csv";
		return new ContatoExportacaoPreparada(exportacao.getPublicId(), total, arquivo, filtroFixo);
	}

	/** Escreve o CSV (UTF-8 com BOM) em streaming, em transação somente leitura, com cursor de 500 linhas. */
	public void escrever(ContatoExportacaoPreparada preparada, OutputStream saida) throws IOException {
		try {
			Long linhas = leitura.execute(status -> {
				try {
					return transmitir(preparada.filtro(), saida);
				} catch (IOException exception) {
					throw new UncheckedIOException(exception);
				}
			});
			long escritas = linhas == null ? 0 : linhas;
			metrics.contactExportSuccess(escritas);
			log.info("exportacao={} linhas={}", preparada.exportacaoId(), escritas);
		} catch (UncheckedIOException exception) {
			falhar(preparada, exception);
			throw exception.getCause();
		} catch (RuntimeException exception) {
			falhar(preparada, exception);
			throw exception;
		}
	}

	private void falhar(ContatoExportacaoPreparada preparada, RuntimeException exception) {
		metrics.contactExportError();
		log.error("Falha ao transmitir exportação de contatos: exportacao={} tipo={}", preparada.exportacaoId(),
				exception.getClass().getName());
	}

	private long transmitir(FiltroContato f, OutputStream saida) throws IOException {
		var escritor = new BufferedWriter(new OutputStreamWriter(saida, StandardCharsets.UTF_8));
		escritor.write('\uFEFF');
		var impressor = new CSVPrinter(escritor, FORMATO);
		impressor.printRecord((Object[]) CABECALHO);
		long linhas = 0;
		try (Stream<SolicitacaoContato> cursor = contatoRepository.streamAdmin(f.status(), f.emailStatus(),
				f.motivo(), f.perfil(), f.inicio(), f.fim())) {
			Iterator<SolicitacaoContato> iterador = cursor.iterator();
			List<SolicitacaoContato> lote = new ArrayList<>(TAMANHO_LOTE);
			while (iterador.hasNext() && linhas + lote.size() < LIMITE_LINHAS) {
				lote.add(iterador.next());
				if (lote.size() == TAMANHO_LOTE || !iterador.hasNext() || linhas + lote.size() == LIMITE_LINHAS) {
					// Com @BatchSize(500) em produtos, o lote carrega as coleções em uma única consulta.
					for (SolicitacaoContato contato : lote) impressor.printRecord((Object[]) linha(contato));
					linhas += lote.size();
					lote.clear();
					impressor.flush();
				}
			}
		}
		impressor.flush();
		return linhas;
	}

	static String[] linha(SolicitacaoContato c) {
		ConsentimentoContato consentimento = c.getConsentimento();
		String produtos = c.getProdutos().stream().map(ProdutoContato::getProduto).collect(Collectors.joining("|"));
		return new String[] {
				CsvSeguro.neutralizar(c.getProtocolo().toString()),
				data(c.getCriadoEm()),
				CsvSeguro.neutralizar(c.getNome()),
				CsvSeguro.neutralizar(c.getSobrenome()),
				CsvSeguro.neutralizar(c.getLocalizacao()),
				CsvSeguro.neutralizar(c.getEmail()),
				CsvSeguro.neutralizar(c.getTelefone()),
				c.getPerfil().name(),
				c.getMotivo().name(),
				CsvSeguro.neutralizar(produtos),
				CsvSeguro.neutralizar(c.getMensagem()),
				c.getStatusAtendimento().name(),
				c.getStatusEmail().name(),
				consentimento == null ? "" : CsvSeguro.neutralizar(consentimento.getVersaoAviso()),
				consentimento == null ? "" : data(consentimento.getAceiteEm()),
				data(c.getRetencaoAte())};
	}

	private static String data(Instant instante) {
		return instante == null ? "" : DATA_HORA.format(instante);
	}
}
