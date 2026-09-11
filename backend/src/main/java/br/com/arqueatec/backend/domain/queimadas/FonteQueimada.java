package br.com.arqueatec.backend.domain.queimadas;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;

import java.net.URI;
import java.time.Instant;
import java.util.Locale;
import java.util.Objects;
import java.util.regex.Pattern;

/** Metadados técnicos de uma fonte ambiental pública de queimadas. */
@Entity
@Table(name = "tb_queimadas_fontes")
public class FonteQueimada {
	private static final Pattern CODIGO = Pattern.compile("^[A-Z0-9_]+$");

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	@Column(name = "id_fonte")
	private Long id;

	@Column(name = "ek_codigo", nullable = false, unique = true, length = 30)
	private String codigo;

	@Column(name = "ds_nome", nullable = false, length = 120)
	private String nome;

	@Column(name = "ds_url_base", nullable = false, length = 500)
	private String urlBase;

	@Column(name = "ds_licenca", length = 120)
	private String licenca;

	@Column(name = "ds_versao_metodo", nullable = false, length = 40)
	private String versaoMetodo;

	@Column(name = "fl_ativa", nullable = false)
	private boolean ativa = true;

	@Column(name = "created_at", nullable = false, updatable = false)
	private Instant criadoEm;

	@Column(name = "updated_at", nullable = false)
	private Instant atualizadoEm;

	@Column(name = "created_by")
	private Long criadoPor;

	@Column(name = "updated_by")
	private Long atualizadoPor;

	protected FonteQueimada() {
		// Construtor exigido pelo JPA.
	}

	private FonteQueimada(String codigo, String nome, String urlBase, String licenca,
			String versaoMetodo, Long autorId) {
		this.codigo = validarCodigo(codigo);
		this.nome = textoObrigatorio(nome, 120, "nome");
		this.urlBase = validarUrlBase(urlBase);
		this.licenca = textoOpcional(licenca, 120, "licenca");
		this.versaoMetodo = textoObrigatorio(versaoMetodo, 40, "versaoMetodo");
		this.criadoPor = autorId;
		this.atualizadoPor = autorId;
	}

	public static FonteQueimada criar(String codigo, String nome, String urlBase, String licenca,
			String versaoMetodo) {
		return new FonteQueimada(codigo, nome, urlBase, licenca, versaoMetodo, null);
	}

	public static FonteQueimada criar(String codigo, String nome, String urlBase, String licenca,
			String versaoMetodo, Long autorId) {
		return new FonteQueimada(codigo, nome, urlBase, licenca, versaoMetodo, autorId);
	}

	/** Atualiza metadados sem permitir a troca do código usado na idempotência. */
	public void atualizarMetadados(String nome, String urlBase, String licenca, String versaoMetodo,
			Long autorId) {
		this.nome = textoObrigatorio(nome, 120, "nome");
		this.urlBase = validarUrlBase(urlBase);
		this.licenca = textoOpcional(licenca, 120, "licenca");
		this.versaoMetodo = textoObrigatorio(versaoMetodo, 40, "versaoMetodo");
		this.atualizadoPor = Objects.requireNonNull(autorId, "autorId");
	}

	public void ativar(Long autorId) {
		ativa = true;
		atualizadoPor = Objects.requireNonNull(autorId, "autorId");
	}

	public void desativar(Long autorId) {
		ativa = false;
		atualizadoPor = Objects.requireNonNull(autorId, "autorId");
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

	private static String validarCodigo(String valor) {
		String codigoNormalizado = textoObrigatorio(valor, 30, "codigo").toUpperCase(Locale.ROOT);
		if (!CODIGO.matcher(codigoNormalizado).matches()) {
			throw new IllegalArgumentException("codigo inválido");
		}
		return codigoNormalizado;
	}

	private static String validarUrlBase(String valor) {
		String url = textoObrigatorio(valor, 500, "urlBase");
		try {
			URI uri = URI.create(url);
			if (!"https".equalsIgnoreCase(uri.getScheme()) || uri.getHost() == null) {
				throw new IllegalArgumentException("urlBase inválida");
			}
		} catch (IllegalArgumentException excecao) {
			throw new IllegalArgumentException("urlBase inválida", excecao);
		}
		return url;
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

	public String getCodigo() {
		return codigo;
	}

	public String getNome() {
		return nome;
	}

	public String getUrlBase() {
		return urlBase;
	}

	public String getLicenca() {
		return licenca;
	}

	public String getVersaoMetodo() {
		return versaoMetodo;
	}

	public boolean isAtiva() {
		return ativa;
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
		if (!(objeto instanceof FonteQueimada outra)) {
			return false;
		}
		return id != null && Objects.equals(id, outra.id);
	}

	@Override
	public int hashCode() {
		return getClass().hashCode();
	}
}
