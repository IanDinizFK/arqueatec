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

/** Área mensal queimada em hectares por competência e recorte territorial (MapBiomas). */
@Entity
@Table(name = "tb_queimadas_areas_mensais")
public class AreaMensalQueimada {
	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	@Column(name = "id_area_mensal")
	private Long id;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "fk_lote_id", nullable = false,
			foreignKey = @ForeignKey(name = "fk_queimadas_areas_lote"))
	private LoteQueimada lote;

	@Enumerated(EnumType.STRING)
	@Column(name = "ds_tipo_territorio", nullable = false, length = 12)
	private TipoTerritorio tipoTerritorio;

	@Column(name = "ek_territorio_ibge", nullable = false, length = 7)
	private String territorioIbge;

	@Column(name = "dt_competencia", nullable = false)
	private LocalDate competencia;

	@Column(name = "nu_area_hectares", nullable = false, precision = 18, scale = 4)
	private BigDecimal areaHectares;

	@Column(name = "created_at", nullable = false, updatable = false)
	private Instant criadoEm;

	@Column(name = "updated_at", nullable = false)
	private Instant atualizadoEm;

	@Column(name = "created_by")
	private Long criadoPor;

	@Column(name = "updated_by")
	private Long atualizadoPor;

	protected AreaMensalQueimada() {
		// Construtor exigido pelo JPA.
	}

	private AreaMensalQueimada(LoteQueimada lote, TipoTerritorio tipoTerritorio, String territorioIbge,
			LocalDate competencia, BigDecimal areaHectares, Long autorId) {
		this.lote = Objects.requireNonNull(lote, "lote");
		this.tipoTerritorio = Objects.requireNonNull(tipoTerritorio, "tipoTerritorio");
		this.territorioIbge = tipoTerritorio.validarENormalizarCodigo(territorioIbge);
		this.competencia = validarCompetencia(competencia);
		this.areaHectares = validarAreaHectares(areaHectares);
		this.criadoPor = autorId;
		this.atualizadoPor = autorId;
	}

	public static AreaMensalQueimada criar(LoteQueimada lote, TipoTerritorio tipoTerritorio,
			String territorioIbge, LocalDate competencia, BigDecimal areaHectares) {
		return new AreaMensalQueimada(lote, tipoTerritorio, territorioIbge, competencia, areaHectares, null);
	}

	public static AreaMensalQueimada criar(LoteQueimada lote, TipoTerritorio tipoTerritorio,
			String territorioIbge, LocalDate competencia, BigDecimal areaHectares, Long autorId) {
		return new AreaMensalQueimada(lote, tipoTerritorio, territorioIbge, competencia, areaHectares, autorId);
	}

	public void atualizarAreaHectares(LoteQueimada lote, BigDecimal areaHectares, Long autorId) {
		this.lote = Objects.requireNonNull(lote, "lote");
		this.areaHectares = validarAreaHectares(areaHectares);
		this.atualizadoPor = autorId;
	}

	public Long getId() {
		return id;
	}

	public LoteQueimada getLote() {
		return lote;
	}

	public TipoTerritorio getTipoTerritorio() {
		return tipoTerritorio;
	}

	public String getTerritorioIbge() {
		return territorioIbge;
	}

	public LocalDate getCompetencia() {
		return competencia;
	}

	public BigDecimal getAreaHectares() {
		return areaHectares;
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

	private static LocalDate validarCompetencia(LocalDate data) {
		Objects.requireNonNull(data, "competencia");
		if (data.getDayOfMonth() != 1) {
			throw new IllegalArgumentException("Competência mensal deve ser o primeiro dia do mês: " + data);
		}
		return data;
	}

	private static BigDecimal validarAreaHectares(BigDecimal area) {
		Objects.requireNonNull(area, "areaHectares");
		if (area.compareTo(BigDecimal.ZERO) < 0) {
			throw new IllegalArgumentException("Área em hectares não pode ser negativa: " + area);
		}
		return area;
	}
}
