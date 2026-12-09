package br.com.arqueatec.backend.exception;

import java.util.List;
import java.util.Objects;

/**
 * Documento editorial rejeitado pela lista permitida (spec 026, AC-026-002).
 * Carrega os caminhos dos campos inválidos para o {@code fieldErrors} da resposta 400,
 * sem ecoar o conteúdo enviado.
 */
public final class ConteudoNoticiaInvalidoException extends BusinessException {

	/** Campo inválido com caminho no documento (ex.: {@code conteudo.content[3].attrs.alt}). */
	public record CampoInvalido(String campo, String mensagem) {
		public CampoInvalido {
			Objects.requireNonNull(campo, "campo");
			Objects.requireNonNull(mensagem, "mensagem");
		}
	}

	private final List<CampoInvalido> campos;

	public ConteudoNoticiaInvalidoException(List<CampoInvalido> campos) {
		super("VALIDATION_ERROR", "O conteúdo da notícia contém elementos não permitidos.");
		this.campos = List.copyOf(campos);
	}

	public List<CampoInvalido> getCampos() {
		return campos;
	}
}
