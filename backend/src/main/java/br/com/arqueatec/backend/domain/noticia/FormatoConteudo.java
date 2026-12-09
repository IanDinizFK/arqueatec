package br.com.arqueatec.backend.domain.noticia;

/** Formato do corpo da notícia (spec 026). */
public enum FormatoConteudo {
	/** Texto puro; parágrafos separados por quebra de linha (formato original da spec 017). */
	TEXTO,
	/** Documento editorial v1: JSON validado por lista permitida estrita. */
	DOCUMENTO_V1
}
