package br.com.arqueatec.backend.domain.queimadas;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.ForeignKey;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import org.hibernate.annotations.JdbcTypeCode;

import java.sql.Types;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Objects;
import java.util.regex.Pattern;

/** Lote rastreável de coleta e publicação de dados de uma fonte. */
@Entity
@Table(name = "tb_queimadas_lotes")
public class LoteQueimada {
	private static final Pattern HASH_SHA256 = Pattern.compile("^[0-9a-fA-F]{64}$");

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	@Column(name = "id_lote")
	private Long id;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "fk_fonte_id", nullable = false,
			foreignKey = @ForeignKey(name = "fk_queimadas_lotes_fonte"))
	private FonteQueimada fonte;

	@Column(name = "dt_competencia_inicio", nullable = false)
	private LocalDate competenciaInicio;

	@Column(name = "dt_competencia_fim", nullable = false)
	private LocalDate competenciaFim;

	@Enumerated(EnumType.STRING)
	@Column(name = "ds_status", nullable = false, length = 20)
	private StatusLoteQueimada status;

	@Column(name = "ds_versao_schema", nullable = false, length = 40)
	private String versaoSchema;

	@Column(name = "ek_hash_conteudo", length = 64, columnDefinition = "char(64)")
	@JdbcTypeCode(Types.CHAR)
	private String hashConteudo;

	@Column(name = "dt_inicio", nullable = false)
	private Instant inicio;

	@Column(name = "dt_fim")
	private Instant fim;

	@Column(name = "dt_publicacao")
	private Instant publicacao;

	@Column(name = "nu_recebidos", nullable = false)
	private long recebidos;

	@Column(name = "nu_aceitos", nullable = false)
	private long aceitos;

	@Column(name = "nu_deduplicados", nullable = false)
	private long deduplicados;

	@Column(name = "nu_rejeitados", nullable = false)
	private long rejeitados;

	@Column(name = "ds_codigo_erro", length = 60)
	private String codigoErro;

	@Column(name = "ds_erro_resumido", length = 500)
	private String erroResumido;

	@Column(name = "created_at", nullable = false, updatable = false)
	private Instant criadoEm;

	@Column(name = "updated_at", nullable = false)
	private Instant atualizadoEm;

	@Column(name = "created_by")
	private Long criadoPor;

	@Column(name = "updated_by")
	private Long atualizadoPor;

	protected LoteQueimada() {
		// Construtor exigido pelo JPA.
	}

	private LoteQueimada(FonteQueimada fonte, LocalDate competenciaInicio, LocalDate competenciaFim,
			String versaoSchema, Instant inicio, Long autorId) {
		this.fonte = Objects.requireNonNull(fonte, "fonte");
		this.competenciaInicio = Objects.requireNonNull(competenciaInicio, "competenciaInicio");
		this.competenciaFim = Objects.requireNonNull(competenciaFim, "competenciaFim");
		if (competenciaFim.isBefore(competenciaInicio)) {
			throw new IllegalArgumentException("Período de competência inválido");
		}
		this.versaoSchema = textoObrigatorio(versaoSchema, 40, "versaoSchema");
		this.inicio = Objects.requireNonNull(inicio, "inicio");
		this.status = StatusLoteQueimada.PROCESSANDO;
		this.criadoPor = autorId;
		this.atualizadoPor = autorId;
	}

	public static LoteQueimada iniciar(FonteQueimada fonte, LocalDate competenciaInicio,
			LocalDate competenciaFim, String versaoSchema, Instant inicio) {
		return new LoteQueimada(fonte, competenciaInicio, competenciaFim, versaoSchema, inicio, null);
	}

	public static LoteQueimada iniciar(FonteQueimada fonte, LocalDate competenciaInicio,
			LocalDate competenciaFim, String versaoSchema, Instant inicio, Long autorId) {
		return new LoteQueimada(fonte, competenciaInicio, competenciaFim, versaoSchema, inicio, autorId);
	}

	public static LoteQueimada criar(FonteQueimada fonte, LocalDate competenciaInicio,
			LocalDate competenciaFim, String versaoSchema, Instant inicio) {
		return iniciar(fonte, competenciaInicio, competenciaFim, versaoSchema, inicio);
	}

	/** Registra o hash da carga enquanto o lote ainda pode ser processado. */
	public void registrarHashConteudo(String hash) {
		exigirProcessando();
		Objects.requireNonNull(hash, "hashConteudo");
		if (!HASH_SHA256.matcher(hash).matches()) {
			throw new IllegalArgumentException("hashConteudo inválido");
		}
		hashConteudo = hash.toLowerCase(java.util.Locale.ROOT);
	}

	/** Atualiza as contagens sem permitir mutação de lote já encerrado. */
	public void registrarContagens(long recebidos, long aceitos, long deduplicados, long rejeitados) {
		exigirProcessando();
		this.recebidos = quantidadeNaoNegativa(recebidos, "recebidos");
		this.aceitos = quantidadeNaoNegativa(aceitos, "aceitos");
		this.deduplicados = quantidadeNaoNegativa(deduplicados, "deduplicados");
		this.rejeitados = quantidadeNaoNegativa(rejeitados, "rejeitados");
	}

	public void publicar(Instant quando) {
		publicar(quando, null);
	}

	/** Publica o lote e fixa fim/publicação no mesmo instante UTC. */
	public void publicar(Instant quando, Long autorId) {
		exigirTransicao(StatusLoteQueimada.PUBLICADO);
		Instant instante = Objects.requireNonNull(quando, "quando");
		status = StatusLoteQueimada.PUBLICADO;
		fim = instante;
		publicacao = instante;
		if (autorId != null) {
			atualizadoPor = autorId;
		}
	}

	public void rejeitar(Instant quando, String codigoErro, String erroResumido) {
		rejeitar(quando, codigoErro, erroResumido, null);
	}

	/** Rejeita o lote sem apagar o retrato válido de sua fonte. */
	public void rejeitar(Instant quando, String codigoErro, String erroResumido, Long autorId) {
		exigirTransicao(StatusLoteQueimada.REJEITADO);
		Instant instante = Objects.requireNonNull(quando, "quando");
		status = StatusLoteQueimada.REJEITADO;
		fim = instante;
		this.codigoErro = textoOpcional(codigoErro, 60, "codigoErro");
		this.erroResumido = textoOpcional(erroResumido, 500, "erroResumido");
		if (autorId != null) {
			atualizadoPor = autorId;
		}
	}

	private void exigirProcessando() {
		if (status != StatusLoteQueimada.PROCESSANDO) {
			throw new IllegalStateException("Lote já finalizado");
		}
	}

	private void exigirTransicao(StatusLoteQueimada destino) {
		if (!status.podeTransicionarPara(destino) || status == destino) {
			throw new IllegalStateException("Transição de lote inválida");
		}
	}

	@PrePersist
	void aoPersistir() {
		Instant agora = Instant.now();
		if (criadoEm == null) {
			criadoEm = agora;
		}
		atualizadoEm = agora;
	}

	@PreUpdate
	void aoAtualizar() {
		atualizadoEm = Instant.now();
	}

	private static long quantidadeNaoNegativa(long valor, String campo) {
		if (valor < 0) {
			throw new IllegalArgumentException(campo + " não pode ser negativo");
		}
		return valor;
	}

	private static String textoObrigatorio(String valor, int tamanhoMaximo, String campo) {
		Objects.requireNonNull(valor, campo);
		String normalizado = valor.trim();
		if (normalizado.isEmpty() || normalizado.length() > tamanhoMaximo) {
			throw new IllegalArgumentException(campo + " inválido");
		}
		return normalizado;
	}

	private static String textoOpcional(String valor, int tamanhoMaximo, String campo) {
		if (valor == null || valor.isBlank()) {
			return null;
		}
		return textoObrigatorio(valor, tamanhoMaximo, campo);
	}

	public Long getId() {
		return id;
	}

	public FonteQueimada getFonte() {
		return fonte;
	}

	public LocalDate getCompetenciaInicio() {
		return competenciaInicio;
	}

	public LocalDate getCompetenciaFim() {
		return competenciaFim;
	}

	public StatusLoteQueimada getStatus() {
		return status;
	}

	public String getVersaoSchema() {
		return versaoSchema;
	}

	public String getHashConteudo() {
		return hashConteudo;
	}

	public Instant getInicio() {
		return inicio;
	}

	public Instant getFim() {
		return fim;
	}

	public Instant getPublicacao() {
		return publicacao;
	}

	public long getRecebidos() {
		return recebidos;
	}

	public long getAceitos() {
		return aceitos;
	}

	public long getDeduplicados() {
		return deduplicados;
	}

	public long getRejeitados() {
		return rejeitados;
	}

	public String getCodigoErro() {
		return codigoErro;
	}

	public String getErroResumido() {
		return erroResumido;
	}

	public Instant getCriadoEm() {
		return criadoEm;
	}

	public Instant getAtualizadoEm() {
		return atualizadoEm;
	}

	public Long getCriadoPor() {
		return criadoPor;
	}

	public Long getAtualizadoPor() {
		return atualizadoPor;
	}

	public boolean isEmProcessamento() {
		return status == StatusLoteQueimada.PROCESSANDO;
	}

	public boolean isPublicado() {
		return status == StatusLoteQueimada.PUBLICADO;
	}

	public boolean isRejeitado() {
		return status == StatusLoteQueimada.REJEITADO;
	}

	@Override
	public boolean equals(Object objeto) {
		if (this == objeto) {
			return true;
		}
		if (!(objeto instanceof LoteQueimada outro)) {
			return false;
		}
		return id != null && Objects.equals(id, outro.id);
	}

	@Override
	public int hashCode() {
		return getClass().hashCode();
	}
}
