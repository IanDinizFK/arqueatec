package br.com.arqueatec.backend.domain.auth;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import jakarta.persistence.Version;

import java.time.Instant;
import java.util.Collections;
import java.util.HashSet;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;

/** Usuário administrativo local, sem qualquer regra de autenticação HTTP. */
@Entity
@Table(name = "tb_usuarios")
public class Usuario {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	@Column(name = "id_usuario")
	private Long id;

	@Column(name = "ek_public_id", nullable = false, unique = true, updatable = false)
	private UUID publicId;

	@Column(name = "ds_email", nullable = false, unique = true, length = 254)
	private String email;

	@Column(name = "ds_senha_hash", nullable = false, length = 100)
	private String senhaHash;

	@Column(name = "fl_ativo", nullable = false)
	private boolean ativo = true;

	@Column(name = "dt_ultimo_login")
	private Instant ultimoLogin;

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

	@OneToMany(mappedBy = "usuario", fetch = FetchType.LAZY, cascade = CascadeType.ALL, orphanRemoval = true)
	private final Set<UsuarioRole> roles = new HashSet<>();

	protected Usuario() {
		// Construtor exigido pelo JPA.
	}

	private Usuario(String email, String senhaHash) {
		this.publicId = UUID.randomUUID();
		this.email = normalizarEmail(email);
		this.senhaHash = Objects.requireNonNull(senhaHash, "senhaHash");
		this.versao = 0L;
	}

	public static Usuario criar(String email, String senhaHash) {
		return new Usuario(email, senhaHash);
	}

	@PrePersist
	void aoPersistir() {
		Instant agora = Instant.now();
		if (publicId == null) {
			publicId = UUID.randomUUID();
		}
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

	public void adicionarRole(Role role) {
		roles.add(UsuarioRole.criar(this, role));
	}

	public void registrarLogin(Instant quando) {
		ultimoLogin = Objects.requireNonNull(quando, "quando");
	}

	public void desativar(Long autor) {
		ativo = false;
		excluidoEm = Instant.now();
		excluidoPor = autor;
	}

	public Long getId() {
		return id;
	}

	public UUID getPublicId() {
		return publicId;
	}

	public String getEmail() {
		return email;
	}

	public String getSenhaHash() {
		return senhaHash;
	}

	public boolean isAtivo() {
		return ativo && excluidoEm == null;
	}

	public Instant getUltimoLogin() {
		return ultimoLogin;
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

	public Instant getExcluidoEm() {
		return excluidoEm;
	}

	public Long getExcluidoPor() {
		return excluidoPor;
	}

	public Set<UsuarioRole> getRoles() {
		return Collections.unmodifiableSet(roles);
	}

	public static String normalizarEmail(String valor) {
		Objects.requireNonNull(valor, "email");
		return valor.trim().toLowerCase(java.util.Locale.ROOT);
	}

	@Override
	public boolean equals(Object objeto) {
		if (this == objeto) {
			return true;
		}
		if (!(objeto instanceof Usuario outro)) {
			return false;
		}
		return id != null && Objects.equals(id, outro.id);
	}

	@Override
	public int hashCode() {
		return getClass().hashCode();
	}
}
