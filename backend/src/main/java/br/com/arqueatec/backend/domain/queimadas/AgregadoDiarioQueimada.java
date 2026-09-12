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

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Objects;

/** Agregado diário de métricas de queimadas por território administrativo. */
@Entity
@Table(name = "tb_queimadas_agregados_diarios")
public class AgregadoDiarioQueimada {
	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	@Column(name = "id_agregado")
	private Long id;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "fk_lote_atualizacao_id", nullable = false,
			foreignKey = @ForeignKey(name = "fk_queimadas_agregados_lote"))
	private LoteQueimada loteAtualizacao;

	@Enumerated(EnumType.STRING)
	@Column(name = "ds_tipo_territorio", nullable = false, length = 12)
	private TipoTerritorio tipoTerritorio;

	@Column(name = "ek_territorio_ibge", nullable = false, length = 7)
	private String territorioIbge;

	@Column(name = "dt_referencia", nullable = false)
	private LocalDate dataReferencia;

	@Column(name = "nu_focos", nullable = false)
	private long focos;

	@Column(name = "nu_soma_risco", nullable = false, precision = 20, scale = 6)
	private BigDecimal somaRisco = BigDecimal.ZERO;

	@Column(name = "nu_amostras_risco", nullable = false)
	private long amostrasRisco;

	@Column(name = "nu_soma_frp", nullable = false, precision = 22, scale = 4)
	private BigDecimal somaFrp = BigDecimal.ZERO;

	@Column(name = "nu_amostras_frp", nullable = false)
	private long amostrasFrp;

	@Column(name = "nu_soma_precipitacao", nullable = false, precision = 22, scale = 4)
	private BigDecimal somaPrecipitacao = BigDecimal.ZERO;

	@Column(name = "nu_amostras_precipitacao", nullable = false)
	private long amostrasPrecipitacao;

	@Column(name = "nu_soma_dias_sem_chuva", nullable = false)
	private long somaDiasSemChuva;

	@Column(name = "nu_amostras_dias_sem_chuva", nullable = false)
	private long amostrasDiasSemChuva;

	@Column(name = "created_at", nullable = false, updatable = false)
	private Instant criadoEm;

	@Column(name = "updated_at", nullable = false)
	private Instant atualizadoEm;

	@Column(name = "created_by")
	private Long criadoPor;

	@Column(name = "updated_by")
	private Long atualizadoPor;

	protected AgregadoDiarioQueimada() {
		// Construtor exigido pelo JPA.
	}

	private AgregadoDiarioQueimada(LoteQueimada loteAtualizacao, TipoTerritorio tipoTerritorio,
			String territorioIbge, LocalDate dataReferencia, long focos, BigDecimal somaRisco,
			long amostrasRisco, BigDecimal somaFrp, long amostrasFrp, BigDecimal somaPrecipitacao,
			long amostrasPrecipitacao, long somaDiasSemChuva, long amostrasDiasSemChuva, Long autorId) {
		this.loteAtualizacao = Objects.requireNonNull(loteAtualizacao, "loteAtualizacao");
		this.tipoTerritorio = Objects.requireNonNull(tipoTerritorio, "tipoTerritorio");
		this.territorioIbge = tipoTerritorio.validarENormalizarCodigo(territorioIbge);
		this.dataReferencia = Objects.requireNonNull(dataReferencia, "dataReferencia");
		validarValores(focos, somaRisco, amostrasRisco, somaFrp, amostrasFrp,
				somaPrecipitacao, amostrasPrecipitacao, somaDiasSemChuva, amostrasDiasSemChuva);
		this.focos = focos;
		this.somaRisco = somaRisco != null ? somaRisco : BigDecimal.ZERO;
		this.amostrasRisco = amostrasRisco;
		this.somaFrp = somaFrp != null ? somaFrp : BigDecimal.ZERO;
		this.amostrasFrp = amostrasFrp;
		this.somaPrecipitacao = somaPrecipitacao != null ? somaPrecipitacao : BigDecimal.ZERO;
		this.amostrasPrecipitacao = amostrasPrecipitacao;
		this.somaDiasSemChuva = somaDiasSemChuva;
		this.amostrasDiasSemChuva = amostrasDiasSemChuva;
		this.criadoPor = autorId;
		this.atualizadoPor = autorId;
	}

	public static AgregadoDiarioQueimada criar(LoteQueimada loteAtualizacao, TipoTerritorio tipoTerritorio,
			String territorioIbge, LocalDate dataReferencia, long focos, BigDecimal somaRisco,
			long amostrasRisco, BigDecimal somaFrp, long amostrasFrp, BigDecimal somaPrecipitacao,
			long amostrasPrecipitacao, long somaDiasSemChuva, long amostrasDiasSemChuva) {
		return new AgregadoDiarioQueimada(loteAtualizacao, tipoTerritorio, territorioIbge, dataReferencia,
				focos, somaRisco, amostrasRisco, somaFrp, amostrasFrp, somaPrecipitacao,
				amostrasPrecipitacao, somaDiasSemChuva, amostrasDiasSemChuva, null);
	}

	public static AgregadoDiarioQueimada criar(LoteQueimada loteAtualizacao, TipoTerritorio tipoTerritorio,
			String territorioIbge, LocalDate dataReferencia, long focos, BigDecimal somaRisco,
			long amostrasRisco, BigDecimal somaFrp, long amostrasFrp, BigDecimal somaPrecipitacao,
			long amostrasPrecipitacao, long somaDiasSemChuva, long amostrasDiasSemChuva, Long autorId) {
		return new AgregadoDiarioQueimada(loteAtualizacao, tipoTerritorio, territorioIbge, dataReferencia,
				focos, somaRisco, amostrasRisco, somaFrp, amostrasFrp, somaPrecipitacao,
				amostrasPrecipitacao, somaDiasSemChuva, amostrasDiasSemChuva, autorId);
	}

	public void atualizarAgregados(LoteQueimada lote, long focos, BigDecimal somaRisco, long amostrasRisco,
			BigDecimal somaFrp, long amostrasFrp, BigDecimal somaPrecipitacao, long amostrasPrecipitacao,
			long somaDiasSemChuva, long amostrasDiasSemChuva, Long autorId) {
		this.loteAtualizacao = Objects.requireNonNull(lote, "lote");
		validarValores(focos, somaRisco, amostrasRisco, somaFrp, amostrasFrp,
				somaPrecipitacao, amostrasPrecipitacao, somaDiasSemChuva, amostrasDiasSemChuva);
		this.focos = focos;
		this.somaRisco = somaRisco != null ? somaRisco : BigDecimal.ZERO;
		this.amostrasRisco = amostrasRisco;
		this.somaFrp = somaFrp != null ? somaFrp : BigDecimal.ZERO;
		this.amostrasFrp = amostrasFrp;
		this.somaPrecipitacao = somaPrecipitacao != null ? somaPrecipitacao : BigDecimal.ZERO;
		this.amostrasPrecipitacao = amostrasPrecipitacao;
		this.somaDiasSemChuva = somaDiasSemChuva;
		this.amostrasDiasSemChuva = amostrasDiasSemChuva;
		this.atualizadoPor = autorId;
	}

	public Long getId() {
		return id;
	}

	public LoteQueimada getLoteAtualizacao() {
		return loteAtualizacao;
	}

	public TipoTerritorio getTipoTerritorio() {
		return tipoTerritorio;
	}

	public String getTerritorioIbge() {
		return territorioIbge;
	}

	public LocalDate getDataReferencia() {
		return dataReferencia;
	}

	public long getFocos() {
		return focos;
	}

	public BigDecimal getSomaRisco() {
		return somaRisco;
	}

	public long getAmostrasRisco() {
		return amostrasRisco;
	}

	public BigDecimal getSomaFrp() {
		return somaFrp;
	}

	public long getAmostrasFrp() {
		return amostrasFrp;
	}

	public BigDecimal getSomaPrecipitacao() {
		return somaPrecipitacao;
	}

	public long getAmostrasPrecipitacao() {
		return amostrasPrecipitacao;
	}

	public long getSomaDiasSemChuva() {
		return somaDiasSemChuva;
	}

	public long getAmostrasDiasSemChuva() {
		return amostrasDiasSemChuva;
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

	@PrePersist
	void prePersist() {
		Instant agora = Instant.now();
		if (criadoEm == null) {
			criadoEm = agora;
		}
		if (atualizadoEm == null) {
			atualizadoEm = agora;
		}
	}

	@PreUpdate
	void preUpdate() {
		atualizadoEm = Instant.now();
	}

	private static void validarValores(long focos, BigDecimal somaRisco, long amostrasRisco,
			BigDecimal somaFrp, long amostrasFrp, BigDecimal somaPrecipitacao, long amostrasPrecipitacao,
			long somaDiasSemChuva, long amostrasDiasSemChuva) {
		if (focos < 0) {
			throw new IllegalArgumentException("Contagem de focos não pode ser negativa: " + focos);
		}
		if (amostrasRisco < 0 || amostrasFrp < 0 || amostrasPrecipitacao < 0 || amostrasDiasSemChuva < 0) {
			throw new IllegalArgumentException("Contagem de amostras não pode ser negativa");
		}
		if (somaRisco != null && somaRisco.compareTo(BigDecimal.ZERO) < 0) {
			throw new IllegalArgumentException("Soma de risco não pode ser negativa: " + somaRisco);
		}
		if (somaFrp != null && somaFrp.compareTo(BigDecimal.ZERO) < 0) {
			throw new IllegalArgumentException("Soma de FRP não pode ser negativa: " + somaFrp);
		}
		if (somaPrecipitacao != null && somaPrecipitacao.compareTo(BigDecimal.ZERO) < 0) {
			throw new IllegalArgumentException("Soma de precipitação não pode ser negativa: " + somaPrecipitacao);
		}
		if (somaDiasSemChuva < 0) {
			throw new IllegalArgumentException("Soma de dias sem chuva não pode ser negativa: " + somaDiasSemChuva);
		}
	}
}
