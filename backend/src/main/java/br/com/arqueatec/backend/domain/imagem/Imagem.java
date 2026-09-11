package br.com.arqueatec.backend.domain.imagem;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import org.hibernate.annotations.JdbcTypeCode;

import java.sql.Types;

import java.time.Instant;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.regex.Pattern;

/** Metadados de uma imagem; os bytes e o caminho físico pertencem ao adapter de storage. */
@Entity
@Table(name = "tb_imagens")
public class Imagem {
	private static final long MAX_BYTES = 5L * 1024 * 1024;
	private static final int MAX_DIMENSION = 4096;
	private static final Set<String> CONTENT_TYPES = Set.of("image/jpeg", "image/png", "image/webp");
	private static final Pattern STORAGE_KEY = Pattern.compile(
			"^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\\.(jpg|png|webp)$");
	private static final Pattern SHA_256 = Pattern.compile("^[0-9a-f]{64}$");

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	@Column(name = "id_imagem")
	private Long id;

	@Column(name = "ek_public_id", nullable = false, unique = true, updatable = false)
	private UUID publicId;

	@Column(name = "ds_storage_key", nullable = false, unique = true, updatable = false, length = 180)
	private String storageKey;

	@Column(name = "ds_content_type", nullable = false, updatable = false, length = 30)
	private String contentType;

	@Column(name = "nu_tamanho_bytes", nullable = false, updatable = false)
	private long tamanhoBytes;

	@Column(name = "nu_largura", nullable = false, updatable = false)
	private int largura;

	@Column(name = "nu_altura", nullable = false, updatable = false)
	private int altura;

	@Column(name = "ek_sha256", nullable = false, updatable = false, length = 64,
			columnDefinition = "char(64)")
	@JdbcTypeCode(Types.CHAR)
	private String sha256;

	@Version
	@Column(name = "nu_versao", nullable = false)
	private Long versao;

	@Column(name = "created_at", nullable = false, updatable = false)
	private Instant criadoEm;

	@Column(name = "updated_at", nullable = false)
	private Instant atualizadoEm;

	@Column(name = "created_by")
	private Long criadoPor;

	@Column(name = "updated_by")
	private Long atualizadoPor;

	@Column(name = "deleted_at")
	private Instant excluidoEm;

	@Column(name = "deleted_by")
	private Long excluidoPor;

	protected Imagem() {
		// Construtor exigido pelo JPA.
	}

	private Imagem(UUID publicId, String storageKey, String contentType, long tamanhoBytes,
			int largura, int altura, String sha256, Long autorId) {
		this.publicId = Objects.requireNonNull(publicId, "publicId");
		this.storageKey = validarStorageKey(storageKey);
		this.contentType = validarContentType(contentType);
		this.tamanhoBytes = validarIntervalo(tamanhoBytes, MAX_BYTES, "tamanhoBytes");
		this.largura = (int) validarIntervalo(largura, MAX_DIMENSION, "largura");
		this.altura = (int) validarIntervalo(altura, MAX_DIMENSION, "altura");
		this.sha256 = validarSha256(sha256);
		this.versao = 0L;
		this.criadoPor = autorId;
		this.atualizadoPor = autorId;
	}

	public static Imagem criar(UUID publicId, String storageKey, String contentType, long tamanhoBytes,
			int largura, int altura, String sha256, Long autorId) {
		return new Imagem(publicId, storageKey, contentType, tamanhoBytes, largura, altura, sha256, autorId);
	}

	public void excluir(Long autorId, Instant quando) {
		if (excluidoEm != null) return;
		excluidoEm = Objects.requireNonNull(quando, "quando");
		excluidoPor = Objects.requireNonNull(autorId, "autorId");
		atualizadoPor = autorId;
	}

	public boolean isAtiva() {
		return excluidoEm == null;
	}

	@PrePersist
	void aoPersistir() {
		Instant agora = Instant.now();
		if (publicId == null) publicId = UUID.randomUUID();
		if (versao == null) versao = 0L;
		if (criadoEm == null) criadoEm = agora;
		atualizadoEm = agora;
	}

	@PreUpdate
	void aoAtualizar() {
		atualizadoEm = Instant.now();
	}

	private static String validarStorageKey(String valor) {
		Objects.requireNonNull(valor, "storageKey");
		if (!STORAGE_KEY.matcher(valor).matches()) throw new IllegalArgumentException("storageKey inválida");
		return valor;
	}

	private static String validarContentType(String valor) {
		Objects.requireNonNull(valor, "contentType");
		if (!CONTENT_TYPES.contains(valor)) throw new IllegalArgumentException("contentType inválido");
		return valor;
	}

	private static long validarIntervalo(long valor, long maximo, String campo) {
		if (valor < 1 || valor > maximo) throw new IllegalArgumentException(campo + " fora do limite");
		return valor;
	}

	private static String validarSha256(String valor) {
		Objects.requireNonNull(valor, "sha256");
		if (!SHA_256.matcher(valor).matches()) throw new IllegalArgumentException("sha256 inválido");
		return valor;
	}

	public Long getId() { return id; }
	public UUID getPublicId() { return publicId; }
	public String getStorageKey() { return storageKey; }
	public String getContentType() { return contentType; }
	public long getTamanhoBytes() { return tamanhoBytes; }
	public int getLargura() { return largura; }
	public int getAltura() { return altura; }
	public String getSha256() { return sha256; }
	public Long getVersao() { return versao; }
	public Instant getCriadoEm() { return criadoEm; }
	public Instant getAtualizadoEm() { return atualizadoEm; }
	public Long getCriadoPor() { return criadoPor; }
	public Long getAtualizadoPor() { return atualizadoPor; }
	public Instant getExcluidoEm() { return excluidoEm; }
	public Long getExcluidoPor() { return excluidoPor; }

	@Override
	public boolean equals(Object objeto) {
		if (this == objeto) return true;
		if (!(objeto instanceof Imagem outra)) return false;
		return id != null && Objects.equals(id, outra.id);
	}

	@Override
	public int hashCode() {
		return getClass().hashCode();
	}
}
