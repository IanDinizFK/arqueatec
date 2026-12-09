package br.com.arqueatec.backend.domain.noticia;

import br.com.arqueatec.backend.domain.imagem.Imagem;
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
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import org.hibernate.annotations.Fetch;
import org.hibernate.annotations.FetchMode;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import jakarta.persistence.Version;

import java.net.URI;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Locale;
import java.util.Objects;
import java.util.UUID;
import java.util.regex.Pattern;

/** Agregado editorial de uma notícia, independente da camada HTTP. */
@Entity
@Table(name = "tb_noticias")
public class Noticia {
	private static final Pattern SLUG = Pattern.compile("^[a-z0-9]+(?:-[a-z0-9]+)*$");

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	@Column(name = "id_noticia")
	private Long id;

	@Column(name = "ek_public_id", nullable = false, unique = true, updatable = false)
	private UUID publicId;

	@Column(name = "ek_slug", nullable = false, length = 180)
	private String slug;

	@Column(name = "ds_tag", nullable = false, length = 80)
	private String tag;

	@Column(name = "ds_titulo", nullable = false, length = 200)
	private String titulo;

	@Column(name = "ds_resumo", nullable = false, length = 600)
	private String resumo;

	@Column(name = "ds_contexto_publicacao", length = 600)
	private String contextoPublicacao;

	@Column(name = "tx_conteudo", nullable = false, columnDefinition = "TEXT")
	private String conteudo;

	@Enumerated(EnumType.STRING)
	@Column(name = "ds_formato_conteudo", nullable = false, length = 20)
	private FormatoConteudo formatoConteudo = FormatoConteudo.TEXTO;

	/**
	 * Figuras do corpo (spec 026). Carregadas junto da notícia (subselect) porque o mapeamento HTTP
	 * acontece fora da transação ({@code open-in-view: false}).
	 */
	@OneToMany(mappedBy = "noticia", cascade = jakarta.persistence.CascadeType.ALL, orphanRemoval = true,
			fetch = FetchType.EAGER)
	@Fetch(FetchMode.SUBSELECT)
	@OrderBy("posicao ASC")
	private List<NoticiaImagemConteudo> imagensConteudo = new ArrayList<>();

	@Column(name = "dt_publicacao")
	private Instant publicacao;

	@ManyToOne(fetch = FetchType.LAZY, optional = true)
	@JoinColumn(name = "fk_imagem_id", foreignKey = @ForeignKey(name = "fk_noticias_imagem"))
	private Imagem imagem;

	@Column(name = "ds_imagem_alt", length = 300)
	private String imagemAlt;

	@Column(name = "ds_destino", length = 500)
	private String destino;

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

	protected Noticia() {
		// Construtor exigido pelo JPA.
	}

	private Noticia(UUID publicId, String slug, String tag, String titulo, String resumo, String conteudo,
			Instant publicacao, Imagem imagem, String imagemAlt, String destino,
			EstadoEditorial estado, int ordem, Long autorId) {
		this.publicId = publicId == null ? UUID.randomUUID() : publicId;
		this.slug = normalizarSlug(slug);
		this.tag = textoObrigatorio(tag, 80, "tag");
		this.titulo = textoObrigatorio(titulo, 200, "titulo");
		this.resumo = textoObrigatorio(resumo, 600, "resumo");
		this.conteudo = textoObrigatorio(conteudo, Integer.MAX_VALUE, "conteudo");
		this.publicacao = publicacao;
		this.imagem = imagem;
		this.imagemAlt = validarImagemAlt(imagem, imagemAlt);
		this.destino = normalizarDestino(destino);
		this.estado = Objects.requireNonNull(estado, "estado");
		this.ordem = validarOrdem(ordem);
		this.versao = 0L;
		this.criadoPor = autorId;
		this.atualizadoPor = autorId;
		validarEstadoEditorial(Instant.now());
	}

	/** Cria uma notícia com UUID definido (útil para seeds rastreáveis). */
	public static Noticia criar(UUID publicId, String slug, String tag, String titulo, String resumo,
			String conteudo, Instant publicacao, Imagem imagem, String imagemAlt, String destino,
			EstadoEditorial estado, int ordem, Long autorId) {
		return new Noticia(publicId, slug, tag, titulo, resumo, conteudo, publicacao, imagem, imagemAlt,
				destino, estado, ordem, autorId);
	}

	/** Cria uma notícia nova com estado inicial de rascunho. */
	public static Noticia criar(String slug, String tag, String titulo, String resumo, String conteudo,
			Imagem imagem, String imagemAlt, String destino, int ordem, Long autorId) {
		return criar(null, slug, tag, titulo, resumo, conteudo, null, imagem, imagemAlt, destino,
				EstadoEditorial.RASCUNHO, ordem, autorId);
	}

	/** Atualiza os campos editoriais e aplica as regras do estado solicitado. */
	public void atualizar(String slug, String tag, String titulo, String resumo, String conteudo,
			Instant publicacao, Imagem imagem, String imagemAlt, String destino,
			EstadoEditorial estado, int ordem, Long autorId, Instant agora) {
		this.slug = normalizarSlug(slug);
		this.tag = textoObrigatorio(tag, 80, "tag");
		this.titulo = textoObrigatorio(titulo, 200, "titulo");
		this.resumo = textoObrigatorio(resumo, 600, "resumo");
		this.conteudo = textoObrigatorio(conteudo, Integer.MAX_VALUE, "conteudo");
		this.publicacao = publicacao;
		this.imagem = imagem;
		this.imagemAlt = validarImagemAlt(imagem, imagemAlt);
		this.destino = normalizarDestino(destino);
		this.estado = Objects.requireNonNull(estado, "estado");
		this.ordem = validarOrdem(ordem);
		this.atualizadoPor = Objects.requireNonNull(autorId, "autorId");
		validarEstadoEditorial(Objects.requireNonNull(agora, "agora"));
	}

	/**
	 * Define o formato do corpo e sincroniza as imagens das figuras na ordem em que aparecem.
	 * A sincronização reaproveita as posições existentes para não violar a unicidade
	 * (notícia, posição) durante o flush.
	 */
	public void definirFormatoConteudo(FormatoConteudo formato, List<Imagem> imagensDoCorpo) {
		this.formatoConteudo = Objects.requireNonNull(formato, "formato");
		List<Imagem> imagens = formato == FormatoConteudo.TEXTO ? List.of()
				: List.copyOf(Objects.requireNonNull(imagensDoCorpo, "imagensDoCorpo"));
		if (imagens.size() > 10) {
			throw new IllegalArgumentException("imagens do conteúdo acima do limite");
		}
		for (int posicao = 0; posicao < imagens.size(); posicao++) {
			Imagem imagem = imagens.get(posicao);
			if (posicao < imagensConteudo.size()) {
				imagensConteudo.get(posicao).substituirImagem(imagem);
			} else {
				imagensConteudo.add(new NoticiaImagemConteudo(this, posicao, imagem));
			}
		}
		while (imagensConteudo.size() > imagens.size()) {
			imagensConteudo.remove(imagensConteudo.size() - 1);
		}
	}

	/** Publica o conteúdo usando a data já informada ou o instante atual. */
	public void publicar(Instant agora, Long autorId) {
		Instant instante = Objects.requireNonNull(agora, "agora");
		if (publicacao == null) {
			publicacao = instante;
		}
		validarEstadoEditorial(instante);
		estado = EstadoEditorial.PUBLICADO;
		if (autorId != null) atualizadoPor = autorId;
	}

	public void publicar(Instant agora) {
		publicar(agora, null);
	}

	/** Arquiva a notícia sem remover seus dados editoriais. */
	public void arquivar(Long autorId) {
		estado = EstadoEditorial.ARQUIVADO;
		atualizadoPor = Objects.requireNonNull(autorId, "autorId");
	}

	/** Define o estado de forma centralizada para a camada de aplicação. */
	public void definirEstado(EstadoEditorial novoEstado, Instant agora, Long autorId) {
		EstadoEditorial estadoSeguro = Objects.requireNonNull(novoEstado, "estado");
		if (estadoSeguro == EstadoEditorial.PUBLICADO) {
			publicar(Objects.requireNonNull(agora, "agora"), autorId);
			return;
		}
		estado = estadoSeguro;
		atualizadoPor = Objects.requireNonNull(autorId, "autorId");
	}

	/** Remove logicamente a notícia; a operação é idempotente. */
	public void excluir(Long autorId, Instant quando) {
		if (excluidoEm != null) {
			return;
		}
		excluidoEm = Objects.requireNonNull(quando, "quando");
		excluidoPor = Objects.requireNonNull(autorId, "autorId");
		atualizadoPor = autorId;
	}

	public boolean isAtiva() {
		return excluidoEm == null;
	}

	public boolean isDisponivelPublicamente(Instant agora) {
		return isAtiva() && estado == EstadoEditorial.PUBLICADO && publicacao != null
				&& !publicacao.isAfter(Objects.requireNonNull(agora, "agora"));
	}

	@PrePersist
	void aoPersistir() {
		Instant agora = Instant.now();
		if (publicId == null) publicId = UUID.randomUUID();
		if (versao == null) versao = 0L;
		if (criadoEm == null) criadoEm = agora;
		atualizadoEm = agora;
		validarEstadoEditorial(agora);
	}

	@PreUpdate
	void aoAtualizar() {
		atualizadoEm = Instant.now();
		validarEstadoEditorial(atualizadoEm);
	}

	private void validarEstadoEditorial(Instant agora) {
		if (publicacao != null && publicacao.isAfter(agora)) {
			throw new IllegalArgumentException("Data de publicação futura");
		}
		if (estado == EstadoEditorial.PUBLICADO) {
			if (publicacao == null) throw new IllegalArgumentException("Publicação exige data");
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

	private static String validarImagemAlt(Imagem imagem, String valor) {
		if (imagem == null) {
			if (valor != null && !valor.isBlank()) throw new IllegalArgumentException("alt sem imagem");
			return null;
		}
		return textoObrigatorio(valor, 300, "imagemAlt");
	}

	private static String normalizarDestino(String valor) {
		if (valor == null || valor.isBlank()) return null;
		String destinoNormalizado = valor.trim();
		if (destinoNormalizado.startsWith("/") && !destinoNormalizado.startsWith("//")) {
			return destinoNormalizado;
		}
		try {
			URI uri = URI.create(destinoNormalizado);
			if ("https".equalsIgnoreCase(uri.getScheme()) && uri.getHost() != null) {
				return destinoNormalizado;
			}
		} catch (IllegalArgumentException ignored) {
			// Convertido para a mesma falha de validação abaixo, sem ecoar a URL.
		}
		throw new IllegalArgumentException("destino inválido");
	}

	private static int validarOrdem(int valor) {
		if (valor < 0) throw new IllegalArgumentException("ordem inválida");
		return valor;
	}

	public Long getId() { return id; }
	public UUID getPublicId() { return publicId; }
	public String getSlug() { return slug; }
	public String getTag() { return tag; }
	public String getTitulo() { return titulo; }
	public String getResumo() { return resumo; }
	public String getContextoPublicacao() { return contextoPublicacao; }
	public void definirContextoPublicacao(String contexto) {
		if (contexto != null && contexto.length() > 600) throw new IllegalArgumentException("contextoPublicacao inválido");
		this.contextoPublicacao = contexto == null ? null : contexto.trim();
	}
	public String getConteudo() { return conteudo; }
	public FormatoConteudo getFormatoConteudo() { return formatoConteudo; }
	public List<NoticiaImagemConteudo> getImagensConteudo() { return Collections.unmodifiableList(imagensConteudo); }
	public Instant getPublicacao() { return publicacao; }
	public Imagem getImagem() { return imagem; }
	public Long getImagemId() { return imagem == null ? null : imagem.getId(); }
	public String getImagemAlt() { return imagemAlt; }
	public String getDestino() { return destino; }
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
		if (!(objeto instanceof Noticia outra)) return false;
		return id != null && Objects.equals(id, outra.id);
	}

	@Override
	public int hashCode() {
		return getClass().hashCode();
	}
}
