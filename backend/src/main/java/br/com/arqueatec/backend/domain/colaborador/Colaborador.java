package br.com.arqueatec.backend.domain.colaborador;

import br.com.arqueatec.backend.domain.imagem.Imagem;
import br.com.arqueatec.backend.domain.noticia.EstadoEditorial;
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
import jakarta.persistence.Version;

import java.time.Instant;
import java.util.Locale;
import java.util.Objects;
import java.util.UUID;
import java.util.regex.Pattern;

/** Agregado editorial de um colaborador, independente da camada HTTP. */
@Entity
@Table(name = "tb_colaboradores")
public class Colaborador {
	private static final Pattern SLUG = Pattern.compile("^[a-z0-9]+(?:-[a-z0-9]+)*$");

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	@Column(name = "id_colaborador")
	private Long id;

	@Column(name = "ek_public_id", nullable = false, unique = true, updatable = false)
	private UUID publicId;

	@Column(name = "ek_slug", nullable = false, length = 180)
	private String slug;

	@Column(name = "ds_nome", nullable = false, length = 200)
	private String nome;

	@Column(name = "ds_funcao", nullable = false, length = 150)
	private String funcao;

	@Column(name = "ds_credenciais", length = 300)
	private String credenciais;

	@Column(name = "tx_biografia", columnDefinition = "TEXT")
	private String biografia;

	@ManyToOne(fetch = FetchType.LAZY, optional = true)
	@JoinColumn(name = "fk_imagem_id", foreignKey = @ForeignKey(name = "fk_colaborador_imagem"))
	private Imagem imagem;

	@Column(name = "ds_imagem_alt", length = 300)
	private String imagemAlt;

	@Column(name = "ds_url_social", length = 500)
	private String urlSocial;

	@Column(name = "ds_posicao_imagem", length = 80)
	private String posicaoImagem;

	@Column(name = "fl_publicacao_autorizada", nullable = false)
	private boolean publicacaoAutorizada;

	@Enumerated(EnumType.STRING)
	@Column(name = "ds_estado_editorial", nullable = false, length = 20)
	private EstadoEditorial estado = EstadoEditorial.RASCUNHO;

	@Column(name = "nu_ordem", nullable = false)
	private int ordem;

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

	protected Colaborador() {
		// Construtor exigido pelo JPA.
	}

	private Colaborador(UUID publicId, String slug, String nome, String funcao, String credenciais,
			String biografia, Imagem imagem, String imagemAlt, String posicaoImagem, String urlSocial,
			boolean publicacaoAutorizada, EstadoEditorial estado, int ordem, Long autorId) {
		this.publicId = publicId == null ? UUID.randomUUID() : publicId;
		this.slug = normalizarSlug(slug);
		this.nome = textoObrigatorio(nome, 200, "nome");
		this.funcao = textoObrigatorio(funcao, 150, "funcao");
		this.credenciais = textoOpcional(credenciais, 300, "credenciais");
		this.biografia = textoOpcional(biografia, Integer.MAX_VALUE, "biografia");
		this.imagem = imagem;
		this.imagemAlt = validarImagemAlt(imagem, imagemAlt);
		this.posicaoImagem = textoOpcional(posicaoImagem, 80, "posicaoImagem");
		this.urlSocial = textoOpcional(urlSocial, 500, "urlSocial");
		this.publicacaoAutorizada = publicacaoAutorizada;
		this.estado = Objects.requireNonNull(estado, "estado");
		this.ordem = validarOrdem(ordem);
		this.versao = 0L;
		this.criadoPor = autorId;
		this.atualizadoPor = autorId;
		validarPublicacao();
	}

	/** Cria um colaborador com UUID definido, útil para seeds rastreáveis. */
	public static Colaborador criar(UUID publicId, String slug, String nome, String funcao,
			String credenciais, String biografia, Imagem imagem, String imagemAlt, String posicaoImagem,
			String urlSocial, boolean publicacaoAutorizada, EstadoEditorial estado, int ordem,
			Long autorId) {
		return new Colaborador(publicId, slug, nome, funcao, credenciais, biografia, imagem, imagemAlt,
				posicaoImagem, urlSocial, publicacaoAutorizada, estado, ordem, autorId);
	}

	/** Cria um colaborador novo em rascunho. */
	public static Colaborador criar(String slug, String nome, String funcao, String credenciais,
			String biografia, Imagem imagem, String imagemAlt, String posicaoImagem, String urlSocial,
			int ordem, Long autorId) {
		return criar(null, slug, nome, funcao, credenciais, biografia, imagem, imagemAlt, posicaoImagem,
				urlSocial, false, EstadoEditorial.RASCUNHO, ordem, autorId);
	}

	/** Atualiza campos editoriais e aplica a validação do estado solicitado. */
	public void atualizar(String slug, String nome, String funcao, String credenciais, String biografia,
			Imagem imagem, String imagemAlt, String posicaoImagem, String urlSocial,
			boolean publicacaoAutorizada, EstadoEditorial estado, int ordem, Long autorId) {
		this.slug = normalizarSlug(slug);
		this.nome = textoObrigatorio(nome, 200, "nome");
		this.funcao = textoObrigatorio(funcao, 150, "funcao");
		this.credenciais = textoOpcional(credenciais, 300, "credenciais");
		this.biografia = textoOpcional(biografia, Integer.MAX_VALUE, "biografia");
		this.imagem = imagem;
		this.imagemAlt = validarImagemAlt(imagem, imagemAlt);
		this.posicaoImagem = textoOpcional(posicaoImagem, 80, "posicaoImagem");
		this.urlSocial = textoOpcional(urlSocial, 500, "urlSocial");
		this.publicacaoAutorizada = publicacaoAutorizada;
		this.estado = Objects.requireNonNull(estado, "estado");
		this.ordem = validarOrdem(ordem);
		this.atualizadoPor = Objects.requireNonNull(autorId, "autorId");
		validarPublicacao();
	}

	/** Publica o perfil após validar autorização, imagem e texto alternativo. */
	public void publicar(Long autorId) {
		validarRequisitosPublicacao();
		this.estado = EstadoEditorial.PUBLICADO;
		this.atualizadoPor = autorId;
	}

	/** Arquiva o perfil sem remover os dados editoriais. */
	public void arquivar(Long autorId) {
		this.estado = EstadoEditorial.ARQUIVADO;
		this.atualizadoPor = Objects.requireNonNull(autorId, "autorId");
	}

	/** Define o estado de forma centralizada para a camada de aplicação. */
	public void definirEstado(EstadoEditorial novoEstado, Long autorId) {
		EstadoEditorial estadoSeguro = Objects.requireNonNull(novoEstado, "estado");
		if (estadoSeguro == EstadoEditorial.PUBLICADO) {
			publicar(autorId);
			return;
		}
		this.estado = estadoSeguro;
		this.atualizadoPor = Objects.requireNonNull(autorId, "autorId");
	}

	/** Remove logicamente o colaborador; a operação é idempotente. */
	public void excluir(Long autorId, Instant quando) {
		if (excluidoEm != null) return;
		excluidoEm = Objects.requireNonNull(quando, "quando");
		excluidoPor = Objects.requireNonNull(autorId, "autorId");
		atualizadoPor = autorId;
	}

	public boolean isAtivo() {
		return excluidoEm == null;
	}

	/** Alias de leitura usado pelos agregados editoriais existentes. */
	public boolean isAtiva() {
		return isAtivo();
	}

	public boolean isDisponivelPublicamente() {
		return isAtivo() && estado == EstadoEditorial.PUBLICADO && publicacaoAutorizada
				&& imagem != null && imagemAlt != null && !imagemAlt.isBlank();
	}

	@PrePersist
	void aoPersistir() {
		Instant agora = Instant.now();
		if (publicId == null) publicId = UUID.randomUUID();
		if (versao == null) versao = 0L;
		if (criadoEm == null) criadoEm = agora;
		atualizadoEm = agora;
		validarPublicacao();
	}

	@PreUpdate
	void aoAtualizar() {
		atualizadoEm = Instant.now();
		validarPublicacao();
	}

	private void validarPublicacao() {
		if (estado == EstadoEditorial.PUBLICADO) {
			validarRequisitosPublicacao();
		}
	}

	private void validarRequisitosPublicacao() {
		if (!publicacaoAutorizada || imagem == null || imagemAlt == null || imagemAlt.isBlank()) {
			throw new IllegalArgumentException("Publicação exige autorização, imagem e texto alternativo");
		}
	}

	private static String normalizarSlug(String valor) {
		Objects.requireNonNull(valor, "slug");
		String normalizado = valor.trim().toLowerCase(Locale.ROOT);
		if (!SLUG.matcher(normalizado).matches() || normalizado.length() > 180) {
			throw new IllegalArgumentException("slug inválido");
		}
		return normalizado;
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
		if (valor == null || valor.isBlank()) return null;
		return textoObrigatorio(valor, tamanhoMaximo, campo);
	}

	private static String validarImagemAlt(Imagem imagem, String valor) {
		if (imagem == null) {
			if (valor != null && !valor.isBlank()) throw new IllegalArgumentException("alt sem imagem");
			return null;
		}
		return textoObrigatorio(valor, 300, "imagemAlt");
	}

	private static int validarOrdem(int valor) {
		if (valor < 0) throw new IllegalArgumentException("ordem inválida");
		return valor;
	}

	public Long getId() { return id; }
	public UUID getPublicId() { return publicId; }
	public String getSlug() { return slug; }
	public String getNome() { return nome; }
	public String getFuncao() { return funcao; }
	public String getCredenciais() { return credenciais; }
	public String getBiografia() { return biografia; }
	public Imagem getImagem() { return imagem; }
	public Long getImagemId() { return imagem == null ? null : imagem.getId(); }
	public String getImagemAlt() { return imagemAlt; }
	public String getUrlSocial() { return urlSocial; }
	public String getPosicaoImagem() { return posicaoImagem; }
	public boolean isPublicacaoAutorizada() { return publicacaoAutorizada; }
	public EstadoEditorial getEstado() { return estado; }
	public int getOrdem() { return ordem; }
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
		if (!(objeto instanceof Colaborador outro)) return false;
		return id != null && Objects.equals(id, outro.id);
	}

	@Override
	public int hashCode() {
		return getClass().hashCode();
	}
}
