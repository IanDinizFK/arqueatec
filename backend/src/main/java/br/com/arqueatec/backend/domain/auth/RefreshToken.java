package br.com.arqueatec.backend.domain.auth;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.util.Objects;
import java.util.UUID;

/** Registro persistente de um refresh token opaco, representado apenas pelo hash. */
@Entity
@Table(name = "tb_refresh_tokens")
public class RefreshToken {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	@Column(name = "id_refresh_token")
	private Long id;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "fk_usuario_id", nullable = false)
	private Usuario usuario;

    @Column(name = "ek_token_hash", nullable = false, unique = true, length = 64, columnDefinition = "CHAR(64)")
    @JdbcTypeCode(SqlTypes.CHAR)
    private String tokenHash;

	@Column(name = "ek_familia", nullable = false)
	private UUID familia;

	@Column(name = "dt_expiracao", nullable = false)
	private Instant expiracao;

	@Column(name = "dt_utilizado")
	private Instant utilizadoEm;

	@Column(name = "dt_revogado")
	private Instant revogadoEm;

	@Column(name = "ds_motivo_revogacao", length = 100)
	private String motivoRevogacao;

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

	protected RefreshToken() {
		// Construtor exigido pelo JPA.
	}

	private RefreshToken(Usuario usuario, String tokenHash, UUID familia, Instant expiracao) {
		this.usuario = Objects.requireNonNull(usuario, "usuario");
		this.tokenHash = Objects.requireNonNull(tokenHash, "tokenHash");
		this.familia = Objects.requireNonNull(familia, "familia");
		this.expiracao = Objects.requireNonNull(expiracao, "expiracao");
		this.versao = 0L;
	}

	public static RefreshToken criar(Usuario usuario, String tokenHash, UUID familia, Instant expiracao) {
		return new RefreshToken(usuario, tokenHash, familia, expiracao);
	}

	@PrePersist
	void aoPersistir() {
		Instant agora = Instant.now();
		if (versao == null) {
			versao = 0L;
		}
		if (criadoEm == null) {
			criadoEm = agora;
		}
		atualizadoEm = agora;
	}

	@PreUpdate
	void aoAtualizar() {
		atualizadoEm = Instant.now();
	}

	public boolean estaExpirado(Instant agora) {
		return !expiracao.isAfter(Objects.requireNonNull(agora, "agora"));
	}

	public boolean estaConsumido() {
		return utilizadoEm != null;
	}

	public boolean estaRevogado() {
		return revogadoEm != null;
	}

	public boolean podeSerConsumido(Instant agora) {
		return !estaConsumido() && !estaRevogado() && !estaExpirado(agora);
	}

	public void marcarComoUtilizado(Instant quando) {
		if (utilizadoEm != null || revogadoEm != null) {
			throw new IllegalStateException("Refresh token já foi consumido ou revogado");
		}
		utilizadoEm = Objects.requireNonNull(quando, "quando");
	}

	public void revogar(String motivo, Instant quando) {
		if (revogadoEm == null) {
			revogadoEm = Objects.requireNonNull(quando, "quando");
			motivoRevogacao = motivo == null || motivo.isBlank() ? "REVOGADO" : motivo.substring(0, Math.min(100, motivo.length()));
		}
	}

	public Long getId() {
		return id;
	}

	public Usuario getUsuario() {
		return usuario;
	}

	public String getTokenHash() {
		return tokenHash;
	}

	public UUID getFamilia() {
		return familia;
	}

	public Instant getExpiracao() {
		return expiracao;
	}

	public Instant getUtilizadoEm() {
		return utilizadoEm;
	}

	public Instant getRevogadoEm() {
		return revogadoEm;
	}

	public String getMotivoRevogacao() {
		return motivoRevogacao;
	}

	public Long getVersao() {
		return versao;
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

	@Override
	public boolean equals(Object objeto) {
		if (this == objeto) {
			return true;
		}
		if (!(objeto instanceof RefreshToken outro)) {
			return false;
		}
		return id != null && Objects.equals(id, outro.id);
	}

	@Override
	public int hashCode() {
		return getClass().hashCode();
	}
}
