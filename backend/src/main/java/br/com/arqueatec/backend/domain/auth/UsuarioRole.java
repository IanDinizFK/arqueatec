package br.com.arqueatec.backend.domain.auth;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.Objects;

/** Associação entre um usuário administrativo e uma role permitida. */
@Entity
@Table(name = "tb_usuario_roles")
public class UsuarioRole {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	@Column(name = "id_usuario_role")
	private Long id;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "fk_usuario_id", nullable = false)
	private Usuario usuario;

	@Enumerated(EnumType.STRING)
	@Column(name = "ds_role", nullable = false, length = 30)
	private Role role;

	@Column(name = "created_at", nullable = false, updatable = false)
	private Instant criadoEm;

	@Column(name = "updated_at", nullable = false)
	private Instant atualizadoEm;

	@Column(name = "created_by")
	private Long criadoPor;

	@Column(name = "updated_by")
	private Long atualizadoPor;

	protected UsuarioRole() {
		// Construtor exigido pelo JPA.
	}

	private UsuarioRole(Usuario usuario, Role role) {
		this.usuario = Objects.requireNonNull(usuario, "usuario");
		this.role = Objects.requireNonNull(role, "role");
	}

	static UsuarioRole criar(Usuario usuario, Role role) {
		return new UsuarioRole(usuario, role);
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

	public Long getId() {
		return id;
	}

	public Usuario getUsuario() {
		return usuario;
	}

	public Role getRole() {
		return role;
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
		if (!(objeto instanceof UsuarioRole outra)) {
			return false;
		}
		return id != null && Objects.equals(id, outra.id);
	}

	@Override
	public int hashCode() {
		return getClass().hashCode();
	}
}
