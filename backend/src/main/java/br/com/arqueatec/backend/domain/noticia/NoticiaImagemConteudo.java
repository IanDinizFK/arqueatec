package br.com.arqueatec.backend.domain.noticia;

import br.com.arqueatec.backend.domain.imagem.Imagem;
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
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.Objects;

/** Imagem usada em uma figura do corpo da notícia, na posição em que aparece (spec 026). */
@Entity
@Table(name = "tb_noticia_imagens")
public class NoticiaImagemConteudo {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	@Column(name = "id_noticia_imagem")
	private Long id;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "fk_noticia_id", nullable = false, updatable = false,
			foreignKey = @ForeignKey(name = "fk_noticia_imagens_fk_noticia_id"))
	private Noticia noticia;

	@Column(name = "nu_posicao", nullable = false, updatable = false)
	private short posicao;

	@ManyToOne(fetch = FetchType.EAGER, optional = false)
	@JoinColumn(name = "fk_imagem_id", nullable = false,
			foreignKey = @ForeignKey(name = "fk_noticia_imagens_fk_imagem_id"))
	private Imagem imagem;

	@Column(name = "created_at", nullable = false, updatable = false)
	private Instant criadoEm;

	protected NoticiaImagemConteudo() {
		// Construtor exigido pelo JPA.
	}

	NoticiaImagemConteudo(Noticia noticia, int posicao, Imagem imagem) {
		this.noticia = Objects.requireNonNull(noticia, "noticia");
		this.posicao = (short) posicao;
		this.imagem = Objects.requireNonNull(imagem, "imagem");
	}

	void substituirImagem(Imagem novaImagem) {
		this.imagem = Objects.requireNonNull(novaImagem, "imagem");
	}

	@PrePersist
	void aoPersistir() {
		if (criadoEm == null) {
			criadoEm = Instant.now();
		}
	}

	public Long getId() { return id; }
	public int getPosicao() { return posicao; }
	public Imagem getImagem() { return imagem; }
}
