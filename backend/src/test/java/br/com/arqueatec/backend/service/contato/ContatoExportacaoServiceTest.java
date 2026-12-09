package br.com.arqueatec.backend.service.contato;

import br.com.arqueatec.backend.domain.auditoria.AcaoAuditoria;
import br.com.arqueatec.backend.domain.auditoria.ResultadoAuditoria;
import br.com.arqueatec.backend.domain.contato.ContatoExportacao;
import br.com.arqueatec.backend.domain.contato.MotivoContato;
import br.com.arqueatec.backend.domain.contato.PerfilContato;
import br.com.arqueatec.backend.domain.contato.SolicitacaoContato;
import br.com.arqueatec.backend.domain.contato.StatusAtendimento;
import br.com.arqueatec.backend.exception.ContatoExportacaoLimiteException;
import br.com.arqueatec.backend.exception.ContatoRejeitadoException;
import br.com.arqueatec.backend.observability.OperationalMetrics;
import br.com.arqueatec.backend.repository.ContatoExportacaoRepository;
import br.com.arqueatec.backend.repository.SolicitacaoContatoRepository;
import br.com.arqueatec.backend.service.AuditoriaService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.SimpleTransactionStatus;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.UUID;
import java.util.stream.IntStream;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.api.Assertions.entry;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class ContatoExportacaoServiceTest {
	private static final Instant AGORA = Instant.parse("2026-11-11T12:00:00Z");
	private static final Long AUTOR = 7L;
	private static final String BOM = "﻿";
	private static final FiltroContato SEM_FILTRO = new FiltroContato(null, null, null, null, null, null);

	private SolicitacaoContatoRepository contatoRepository;
	private ContatoExportacaoRepository exportacaoRepository;
	private AuditoriaService auditoriaService;
	private OperationalMetrics metrics;
	private ContatoExportacaoService service;

	@BeforeEach
	void setUp() {
		contatoRepository = mock(SolicitacaoContatoRepository.class);
		exportacaoRepository = mock(ContatoExportacaoRepository.class);
		auditoriaService = mock(AuditoriaService.class);
		metrics = mock(OperationalMetrics.class);
		PlatformTransactionManager tm = mock(PlatformTransactionManager.class);
		when(tm.getTransaction(any())).thenReturn(new SimpleTransactionStatus());
		service = new ContatoExportacaoService(contatoRepository, exportacaoRepository, auditoriaService, metrics,
				Clock.fixed(AGORA, ZoneOffset.UTC), tm);
		when(exportacaoRepository.save(any(ContatoExportacao.class))).thenAnswer(invocacao -> {
			ContatoExportacao exportacao = invocacao.getArgument(0);
			ReflectionTestUtils.setField(exportacao, "id", 99L);
			return exportacao;
		});
	}

	@Test
	void deveRejeitarAcimaDoLimiteSemGravarNemAuditar() {
		when(contatoRepository.contarAdmin(any(), any(), any(), any(), any(), any())).thenReturn(5001L);

		assertThatThrownBy(() -> service.preparar(SEM_FILTRO, AUTOR))
				.isInstanceOfSatisfying(ContatoExportacaoLimiteException.class, exception -> {
					assertThat(exception.getCode()).isEqualTo("EXPORT_LIMIT_EXCEEDED");
					assertThat(exception.getLimite()).isEqualTo(5000);
					assertThat(exception.getEncontrados()).isEqualTo(5001L);
				});
		verify(exportacaoRepository, never()).save(any());
		verify(auditoriaService, never()).registrar(any(), any(), any(), any(), any(), any());
		verify(contatoRepository, never()).streamAdmin(any(), any(), any(), any(), any(), any());
		verify(metrics).contactExportLimit();
	}

	@Test
	void deveAceitarExatamenteOLimite() {
		when(contatoRepository.contarAdmin(any(), any(), any(), any(), any(), any())).thenReturn(5000L);

		ContatoExportacaoPreparada preparada = service.preparar(SEM_FILTRO, AUTOR);

		assertThat(preparada.total()).isEqualTo(5000L);
	}

	@Test
	void deveRegistrarExportacaoEAuditoriaSemPiiAntesDoStream() {
		Instant inicio = Instant.parse("2026-11-01T00:00:00Z");
		// fim omitido é fixado no instante da exportação (janela estável para contagem e stream).
		when(contatoRepository.contarAdmin(StatusAtendimento.RECEBIDA, null, MotivoContato.COMPRA, null, inicio, AGORA))
				.thenReturn(3L);

		ContatoExportacaoPreparada preparada = service.preparar(
				new FiltroContato(StatusAtendimento.RECEBIDA, null, MotivoContato.COMPRA, null, inicio, null), AUTOR);

		ArgumentCaptor<ContatoExportacao> salva = ArgumentCaptor.forClass(ContatoExportacao.class);
		verify(exportacaoRepository).save(salva.capture());
		assertThat(salva.getValue().getUsuarioId()).isEqualTo(AUTOR);
		assertThat(salva.getValue().getLinhas()).isEqualTo(3);
		assertThat(salva.getValue().getFiltros()).containsOnly(
				entry("status", "RECEBIDA"), entry("motivo", "COMPRA"), entry("inicio", "2026-11-01T00:00:00Z"));
		verify(auditoriaService).registrar(eq(AUTOR), eq("contato_exportacao"), eq(99L), eq(AcaoAuditoria.EXPORTAR),
				eq(ResultadoAuditoria.SUCESSO), org.mockito.ArgumentMatchers.argThat(campos -> campos != null && new java.util.TreeSet<>(campos).equals(new java.util.TreeSet<>(List.of("inicio", "motivo", "status")))));
		verify(contatoRepository, never()).streamAdmin(any(), any(), any(), any(), any(), any());
		assertThat(preparada.exportacaoId()).isEqualTo(salva.getValue().getPublicId());
		assertThat(preparada.total()).isEqualTo(3L);
		assertThat(preparada.nomeArquivo()).isEqualTo("contatos-2026-11-11.csv");
	}

	@Test
	void deveRejeitarPeriodoInvertidoNoFiltro() {
		assertThatThrownBy(() -> new FiltroContato(null, null, null, null, AGORA, AGORA.minusSeconds(1)))
				.isInstanceOf(ContatoRejeitadoException.class);
	}

	@Test
	void deveGerarCsvComBomPontoEVirgulaCrlfDatasEProdutos() throws IOException {
		SolicitacaoContato normal = contato("Maria", "Silva", "maria@example.com", "(83) 99999-0000",
				"Texto; com ponto e virgula", List.of("Mel", "Própolis"));
		SolicitacaoContato malicioso = contato("=HYPERLINK(\"http://x\")", "+cmd", "-a@example.com", "@fone",
				"linha1\nlinha2", List.of("Mel"));
		when(contatoRepository.streamAdmin(any(), any(), any(), any(), any(), any()))
				.thenReturn(Stream.of(normal, malicioso));
		ContatoExportacaoPreparada preparada = new ContatoExportacaoPreparada(UUID.randomUUID(), 2,
				"contatos-2026-11-11.csv", SEM_FILTRO);
		ByteArrayOutputStream saida = new ByteArrayOutputStream();

		service.escrever(preparada, saida);

		byte[] bytes = saida.toByteArray();
		assertThat(bytes[0]).isEqualTo((byte) 0xEF);
		assertThat(bytes[1]).isEqualTo((byte) 0xBB);
		assertThat(bytes[2]).isEqualTo((byte) 0xBF);
		String csv = new String(bytes, StandardCharsets.UTF_8);
		assertThat(csv).startsWith(BOM + "Protocolo;Recebido em;Nome;Sobrenome;Localização;E-mail;Telefone;Perfil;Motivo;"
				+ "Produtos;Mensagem;Estado do atendimento;Estado do e-mail;Versão do aviso;Consentimento em;Retenção até\r\n");
		assertThat(csv).endsWith("\r\n");
		assertThat(csv).contains(";11/11/2026 09:00;Maria;Silva;;maria@example.com;(83) 99999-0000;PRODUTOR;COMPRA;"
				+ "Mel|Própolis;\"Texto; com ponto e virgula\";RECEBIDA;PENDENTE;v1;11/11/2026 09:00;12/11/2026 09:00\r\n");
		assertThat(csv).contains("'=HYPERLINK(\"\"http://x\"\")").contains(";'+cmd;").contains(";'-a@example.com;")
				.contains(";'@fone;");
		verify(metrics).contactExportSuccess(2L);
	}

	@Test
	void deveExportarSomenteCabecalhoParaResultadoVazio() throws IOException {
		when(contatoRepository.streamAdmin(any(), any(), any(), any(), any(), any())).thenReturn(Stream.empty());
		ByteArrayOutputStream saida = new ByteArrayOutputStream();

		service.escrever(new ContatoExportacaoPreparada(UUID.randomUUID(), 0, "x.csv", SEM_FILTRO), saida);

		assertThat(new String(saida.toByteArray(), StandardCharsets.UTF_8).split("\r\n")).hasSize(1);
		verify(metrics).contactExportSuccess(0L);
	}

	@Test
	void deveProcessarMaisDeUmLoteSemPerderLinhas() throws IOException {
		List<SolicitacaoContato> contatos = IntStream.range(0, 1203)
				.mapToObj(i -> contato("Nome" + i, "S", "n" + i + "@example.com", "8399", "m", List.of("Mel"))).toList();
		when(contatoRepository.streamAdmin(any(), any(), any(), any(), any(), any())).thenReturn(contatos.stream());
		ByteArrayOutputStream saida = new ByteArrayOutputStream();

		service.escrever(new ContatoExportacaoPreparada(UUID.randomUUID(), 1203, "x.csv", SEM_FILTRO), saida);

		assertThat(new String(saida.toByteArray(), StandardCharsets.UTF_8).split("\r\n")).hasSize(1204);
		verify(metrics).contactExportSuccess(1203L);
	}

	@Test
	void deveContarErroEPropagarFalhaDoStream() {
		when(contatoRepository.streamAdmin(any(), any(), any(), any(), any(), any()))
				.thenThrow(new IllegalStateException("falha"));

		assertThatThrownBy(() -> service.escrever(
				new ContatoExportacaoPreparada(UUID.randomUUID(), 1, "x.csv", SEM_FILTRO), new ByteArrayOutputStream()))
				.isInstanceOf(IllegalStateException.class);
		verify(metrics).contactExportError();
		verify(metrics, never()).contactExportSuccess(anyLong());
	}

	@Test
	void devePropagarIOExceptionDoClienteContandoErro() {
		when(contatoRepository.streamAdmin(any(), any(), any(), any(), any(), any())).thenReturn(Stream.empty());
		OutputStream quebrada = new OutputStream() {
			@Override public void write(int b) throws IOException { throw new IOException("Broken pipe"); }
			@Override public void write(byte[] b, int off, int len) throws IOException { throw new IOException("Broken pipe"); }
		};

		assertThatThrownBy(() -> service.escrever(
				new ContatoExportacaoPreparada(UUID.randomUUID(), 0, "x.csv", SEM_FILTRO), quebrada))
				.isInstanceOf(IOException.class);
		verify(metrics).contactExportError();
	}

	private static SolicitacaoContato contato(String nome, String sobrenome, String email, String telefone,
			String mensagem, List<String> produtos) {
		return SolicitacaoContato.criar("a".repeat(64), "b".repeat(64), nome, sobrenome, null, email, telefone,
				PerfilContato.PRODUTOR, MotivoContato.COMPRA, mensagem, produtos, "v1", "atendimento", AGORA,
				AGORA.plusSeconds(24 * 3600), AGORA.plusSeconds(24 * 3600));
	}
}
