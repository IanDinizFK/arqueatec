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

import java.time.Instant;
import java.time.LocalDate;
import java.util.Objects;

/** Ponteiro do último lote válido e estado operacional de uma fonte. */
@Entity
@Table(name = "tb_queimadas_retratos")
public class RetratoQueimada {
	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	@Column(name = "id_retrato")
	private Long id;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "fk_fonte_id", nullable = false,
			foreignKey = @ForeignKey(name = "fk_queimadas_retratos_fonte"))
	private FonteQueimada fonte;

	@ManyToOne(fetch = FetchType.LAZY, optional = true)
	@JoinColumn(name = "fk_lote_valido_id",
			foreignKey = @ForeignKey(name = "fk_queimadas_retratos_lote"))
	private LoteQueimada loteValido;

	@Enumerated(EnumType.STRING)
	@Column(name = "ds_estado", nullable = false, length = 20)
	private EstadoRetratoQueimada estado;

	@Column(name = "dt_competencia")
	private LocalDate competencia;

	@Column(name = "dt_ultima_tentativa", nullable = false)
	private Instant ultimaTentativa;

	@Column(name = "dt_ultima_publicacao")
	private Instant ultimaPublicacao;

	@Column(name = "ds_ultimo_erro_codigo", length = 60)
	private String ultimoErroCodigo;

	@Column(name = "created_at", nullable = false, updatable = false)
	private Instant criadoEm;

	@Column(name = "updated_at", nullable = false)
	private Instant atualizadoEm;

	@Column(name = "created_by")
	private Long criadoPor;

	@Column(name = "updated_by")
	private Long atualizadoPor;

	protected RetratoQueimada() {
		// Construtor exigido pelo JPA.
	}

	private RetratoQueimada(FonteQueimada fonte, Instant tentativa, Long autorId) {
		this.fonte = Objects.requireNonNull(fonte, "fonte");
		this.ultimaTentativa = Objects.requireNonNull(tentativa, "tentativa");
		this.estado = EstadoRetratoQueimada.INDISPONIVEL;
		this.criadoPor = autorId;
		this.atualizadoPor = autorId;
	}

	public static RetratoQueimada criar(FonteQueimada fonte, Instant tentativa) {
		return new RetratoQueimada(fonte, tentativa, null);
	}

	public static RetratoQueimada criar(FonteQueimada fonte, Instant tentativa, Long autorId) {
		return new RetratoQueimada(fonte, tentativa, autorId);
	}

	/** Publica um lote concluído e atualiza atomicamente o ponteiro válido. */
	public void publicar(LoteQueimada lote, LocalDate competencia, Instant quando) {
		publicar(lote, competencia, quando, null);
	}

	/** Publica somente lote da mesma fonte e com estado terminal publicado. */
	public void publicar(LoteQueimada lote, LocalDate competencia, Instant quando, Long autorId) {
		LoteQueimada loteSeguro = Objects.requireNonNull(lote, "lote");
		if (!loteSeguro.isPublicado()) {
			throw new IllegalArgumentException("Retrato exige lote publicado");
		}
		if (!Objects.equals(fonte, loteSeguro.getFonte())) {
			throw new IllegalArgumentException("Lote pertence a outra fonte");
		}
		if (!estado.podeTransicionarPara(EstadoRetratoQueimada.ATUAL)) {
			throw new IllegalStateException("Transição de retrato inválida");
		}
		this.loteValido = loteSeguro;
		this.competencia = Objects.requireNonNull(competencia, "competencia");
		this.ultimaTentativa = Objects.requireNonNull(quando, "quando");
		this.ultimaPublicacao = quando;
		this.ultimoErroCodigo = null;
		this.estado = EstadoRetratoQueimada.ATUAL;
		this.atualizadoPor = autorId;
	}

	/** Registra falha sem remover ou substituir o último lote válido. */
	public void registrarFalha(Instant quando, String codigoErro) {
		registrarFalha(quando, codigoErro, null);
	}

	public void registrarFalha(Instant quando, String codigoErro, Long autorId) {
		this.ultimaTentativa = Objects.requireNonNull(quando, "quando");
		this.ultimoErroCodigo = textoOpcional(codigoErro, 60, "codigoErro");
		if (loteValido == null) {
			estado = EstadoRetratoQueimada.INDISPONIVEL;
		}
		if (autorId != null) {
			this.atualizadoPor = autorId;
		}
	}

	/** Marca o retrato como desatualizado sem perder a competência válida. */
	public void marcarDesatualizado(Long autorId) {
		if (loteValido == null) {
			throw new IllegalStateException("Retrato sem lote válido");
		}
		if (!estado.podeTransicionarPara(EstadoRetratoQueimada.DESATUALIZADO)) {
			throw new IllegalStateException("Transição de retrato inválida");
		}
		estado = EstadoRetratoQueimada.DESATUALIZADO;
		if (autorId != null) {
			atualizadoPor = autorId;
		}
	}

	public void marcarDesatualizado() {
		marcarDesatualizado(null);
	}

	/** Mantém o estado inicial indisponível apenas quando não há snapshot válido. */
	public void marcarIndisponivel(Long autorId) {
		if (loteValido != null) {
			throw new IllegalStateException("Retrato válido não pode ficar indisponível");
		}
		estado = EstadoRetratoQueimada.INDISPONIVEL;
		if (autorId != null) {
			atualizadoPor = autorId;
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

	private static String textoOpcional(String valor, int tamanhoMaximo, String campo) {
		if (valor == null || valor.isBlank()) {
			return null;
		}
		String normalizado = valor.trim();
		if (normalizado.length() > tamanhoMaximo) {
			throw new IllegalArgumentException(campo + " inválido");
		}
		return normalizado;
	}

	public Long getId() {
		return id;
	}

	public FonteQueimada getFonte() {
		return fonte;
	}

	public LoteQueimada getLoteValido() {
		return loteValido;
	}

	public Long getLoteValidoId() {
		return loteValido == null ? null : loteValido.getId();
	}

	public EstadoRetratoQueimada getEstado() {
		return estado;
	}

	public LocalDate getCompetencia() {
		return competencia;
	}

	public Instant getUltimaTentativa() {
		return ultimaTentativa;
	}

	public Instant getUltimaPublicacao() {
		return ultimaPublicacao;
	}

	public String getUltimoErroCodigo() {
		return ultimoErroCodigo;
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

	public boolean isAtual() {
		return estado == EstadoRetratoQueimada.ATUAL;
	}

	public boolean isDesatualizado() {
		return estado == EstadoRetratoQueimada.DESATUALIZADO;
	}

	public boolean isIndisponivel() {
		return estado == EstadoRetratoQueimada.INDISPONIVEL;
	}

	@Override
	public boolean equals(Object objeto) {
		if (this == objeto) {
			return true;
		}
		if (!(objeto instanceof RetratoQueimada outro)) {
			return false;
		}
		return id != null && Objects.equals(id, outro.id);
	}

	@Override
	public int hashCode() {
		return getClass().hashCode();
	}
}
