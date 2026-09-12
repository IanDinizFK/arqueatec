package br.com.arqueatec.backend.domain.queimadas;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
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

import java.math.BigDecimal;
import java.sql.Types;
import java.time.Instant;
import java.util.Locale;
import java.util.Objects;
import java.util.regex.Pattern;

/** Detecção de foco de queimada com rastreabilidade ao lote e coordenadas exatas. */
@Entity
@Table(name = "tb_queimadas_focos")
public class FocoQueimada {
	private static final Pattern HASH_SHA256 = Pattern.compile("^[0-9a-fA-F]{64}$");
	private static final Pattern CODIGO_ESTADO = Pattern.compile("^[0-9]{2}$");
	private static final Pattern CODIGO_MUNICIPIO = Pattern.compile("^[0-9]{7}$");
	private static final BigDecimal LAT_MIN = new BigDecimal("-90");
	private static final BigDecimal LAT_MAX = new BigDecimal("90");
	private static final BigDecimal LON_MIN = new BigDecimal("-180");
	private static final BigDecimal LON_MAX = new BigDecimal("180");

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	@Column(name = "id_foco")
	private Long id;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "fk_lote_id", nullable = false,
			foreignKey = @ForeignKey(name = "fk_queimadas_focos_lote"))
	private LoteQueimada lote;

	@Column(name = "ek_id_origem", length = 80)
	private String idOrigem;

	@Column(name = "ek_chave_deduplicacao", nullable = false, length = 64, columnDefinition = "char(64)", unique = true)
	@JdbcTypeCode(Types.CHAR)
	private String chaveDeduplicacao;

	@Column(name = "dt_deteccao_gmt", nullable = false)
	private Instant deteccaoGmt;

	@Column(name = "ds_satelite", nullable = false, length = 40)
	private String satelite;

	@Column(name = "ek_estado_ibge", nullable = false, length = 2, columnDefinition = "char(2)")
	@JdbcTypeCode(Types.CHAR)
	private String estadoIbge;

	@Column(name = "ek_municipio_ibge", nullable = false, length = 7, columnDefinition = "char(7)")
	@JdbcTypeCode(Types.CHAR)
	private String municipioIbge;

	@Column(name = "ds_estado", nullable = false, length = 80)
	private String estado;

	@Column(name = "ds_municipio", nullable = false, length = 160)
	private String municipio;

	@Column(name = "ds_bioma", length = 60)
	private String bioma;

	@Column(name = "nu_latitude", nullable = false, precision = 9, scale = 6)
	private BigDecimal latitude;

	@Column(name = "nu_longitude", nullable = false, precision = 9, scale = 6)
	private BigDecimal longitude;

	@Column(name = "nu_dias_sem_chuva")
	private Short diasSemChuva;

	@Column(name = "nu_precipitacao", precision = 12, scale = 4)
	private BigDecimal precipitacao;

	@Column(name = "nu_risco_fogo", precision = 10, scale = 6)
	private BigDecimal riscoFogo;

	@Column(name = "nu_frp", precision = 14, scale = 4)
	private BigDecimal frp;

	@Column(name = "created_at", nullable = false, updatable = false)
	private Instant criadoEm;

	@Column(name = "updated_at", nullable = false)
	private Instant atualizadoEm;

	@Column(name = "created_by")
	private Long criadoPor;

	@Column(name = "updated_by")
	private Long atualizadoPor;

	protected FocoQueimada() {
		// Construtor exigido pelo JPA.
	}

	private FocoQueimada(LoteQueimada lote, String idOrigem, String chaveDeduplicacao, Instant deteccaoGmt,
			String satelite, String estadoIbge, String municipioIbge, String estado, String municipio,
			String bioma, BigDecimal latitude, BigDecimal longitude, Integer diasSemChuva,
			BigDecimal precipitacao, BigDecimal riscoFogo, BigDecimal frp, Long autorId) {
		this.lote = Objects.requireNonNull(lote, "lote");
		this.idOrigem = textoOpcional(idOrigem, 80);
		this.chaveDeduplicacao = validarChaveDeduplicacao(chaveDeduplicacao);
		this.deteccaoGmt = Objects.requireNonNull(deteccaoGmt, "deteccaoGmt");
		this.satelite = textoObrigatorio(satelite, 40, "satelite");
		this.estadoIbge = validarCodigoEstado(estadoIbge);
		this.municipioIbge = validarCodigoMunicipio(municipioIbge);
		this.estado = textoObrigatorio(estado, 80, "estado");
		this.municipio = textoObrigatorio(municipio, 160, "municipio");
		this.bioma = textoOpcional(bioma, 60);
		this.latitude = validarLatitude(latitude);
		this.longitude = validarLongitude(longitude);
		this.diasSemChuva = diasSemChuva != null ? validarDiasSemChuva(diasSemChuva).shortValue() : null;
		this.precipitacao = validarMetricaNaoNegativa(precipitacao, "precipitacao");
		this.riscoFogo = validarMetricaNaoNegativa(riscoFogo, "riscoFogo");
		this.frp = validarMetricaNaoNegativa(frp, "frp");
		this.criadoPor = autorId;
		this.atualizadoPor = autorId;
	}

	public static FocoQueimada criar(LoteQueimada lote, String idOrigem, String chaveDeduplicacao,
			Instant deteccaoGmt, String satelite, String estadoIbge, String municipioIbge, String estado,
			String municipio, String bioma, BigDecimal latitude, BigDecimal longitude, Integer diasSemChuva,
			BigDecimal precipitacao, BigDecimal riscoFogo, BigDecimal frp) {
		return new FocoQueimada(lote, idOrigem, chaveDeduplicacao, deteccaoGmt, satelite, estadoIbge,
				municipioIbge, estado, municipio, bioma, latitude, longitude, diasSemChuva,
				precipitacao, riscoFogo, frp, null);
	}

	public static FocoQueimada criar(LoteQueimada lote, String idOrigem, String chaveDeduplicacao,
			Instant deteccaoGmt, String satelite, String estadoIbge, String municipioIbge, String estado,
			String municipio, String bioma, BigDecimal latitude, BigDecimal longitude, Integer diasSemChuva,
			BigDecimal precipitacao, BigDecimal riscoFogo, BigDecimal frp, Long autorId) {
		return new FocoQueimada(lote, idOrigem, chaveDeduplicacao, deteccaoGmt, satelite, estadoIbge,
				municipioIbge, estado, municipio, bioma, latitude, longitude, diasSemChuva,
				precipitacao, riscoFogo, frp, autorId);
	}

	public Long getId() {
		return id;
	}

	public LoteQueimada getLote() {
		return lote;
	}

	public String getIdOrigem() {
		return idOrigem;
	}

	public String getChaveDeduplicacao() {
		return chaveDeduplicacao;
	}

	public Instant getDeteccaoGmt() {
		return deteccaoGmt;
	}

	public String getSatelite() {
		return satelite;
	}

	public String getEstadoIbge() {
		return estadoIbge;
	}

	public String getMunicipioIbge() {
		return municipioIbge;
	}

	public String getEstado() {
		return estado;
	}

	public String getMunicipio() {
		return municipio;
	}

	public String getBioma() {
		return bioma;
	}

	public BigDecimal getLatitude() {
		return latitude;
	}

	public BigDecimal getLongitude() {
		return longitude;
	}

	public Integer getDiasSemChuva() {
		return diasSemChuva != null ? diasSemChuva.intValue() : null;
	}

	public BigDecimal getPrecipitacao() {
		return precipitacao;
	}

	public BigDecimal getRiscoFogo() {
		return riscoFogo;
	}

	public BigDecimal getFrp() {
		return frp;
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

	private static String textoObrigatorio(String valor, int maximo, String campo) {
		if (valor == null || valor.trim().isEmpty()) {
			throw new IllegalArgumentException("Campo obrigatório: " + campo);
		}
		String ajustado = valor.trim();
		if (ajustado.length() > maximo) {
			throw new IllegalArgumentException(campo + " excede o tamanho máximo de " + maximo + " caracteres");
		}
		return ajustado;
	}

	private static String textoOpcional(String valor, int maximo) {
		if (valor == null) {
			return null;
		}
		String ajustado = valor.trim();
		if (ajustado.isEmpty()) {
			return null;
		}
		if (ajustado.length() > maximo) {
			throw new IllegalArgumentException("Texto excede o tamanho máximo de " + maximo + " caracteres");
		}
		return ajustado;
	}

	private static String validarChaveDeduplicacao(String chave) {
		if (chave == null || !HASH_SHA256.matcher(chave.trim()).matches()) {
			throw new IllegalArgumentException("Chave de deduplicação deve ter 64 caracteres hexadecimais");
		}
		return chave.trim().toLowerCase(Locale.ROOT);
	}

	private static String validarCodigoEstado(String codigo) {
		if (codigo == null || !CODIGO_ESTADO.matcher(codigo.trim()).matches()) {
			throw new IllegalArgumentException("Código IBGE do estado deve ter 2 dígitos: " + codigo);
		}
		return codigo.trim();
	}

	private static String validarCodigoMunicipio(String codigo) {
		if (codigo == null || !CODIGO_MUNICIPIO.matcher(codigo.trim()).matches()) {
			throw new IllegalArgumentException("Código IBGE do município deve ter 7 dígitos: " + codigo);
		}
		return codigo.trim();
	}

	private static BigDecimal validarLatitude(BigDecimal lat) {
		Objects.requireNonNull(lat, "latitude");
		if (lat.compareTo(LAT_MIN) < 0 || lat.compareTo(LAT_MAX) > 0) {
			throw new IllegalArgumentException("Latitude deve estar entre -90 e 90: " + lat);
		}
		return lat;
	}

	private static BigDecimal validarLongitude(BigDecimal lon) {
		Objects.requireNonNull(lon, "longitude");
		if (lon.compareTo(LON_MIN) < 0 || lon.compareTo(LON_MAX) > 0) {
			throw new IllegalArgumentException("Longitude deve estar entre -180 e 180: " + lon);
		}
		return lon;
	}

	private static Integer validarDiasSemChuva(Integer dias) {
		if (dias != null && dias < 0) {
			throw new IllegalArgumentException("Dias sem chuva não pode ser negativo: " + dias);
		}
		return dias;
	}

	private static BigDecimal validarMetricaNaoNegativa(BigDecimal metrica, String nome) {
		if (metrica != null && metrica.compareTo(BigDecimal.ZERO) < 0) {
			throw new IllegalArgumentException(nome + " não pode ser negativo: " + metrica);
		}
		return metrica;
	}
}
