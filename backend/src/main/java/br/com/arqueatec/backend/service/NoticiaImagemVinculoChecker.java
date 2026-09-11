package br.com.arqueatec.backend.service;

import br.com.arqueatec.backend.repository.NoticiaRepository;
import org.springframework.stereotype.Component;

import java.util.Objects;

/** Implementa a porta de vínculo de imagem sem acoplar o módulo de imagens ao domínio editorial. */
@Component
public final class NoticiaImagemVinculoChecker implements ImagemVinculoAtivoChecker {

	private final NoticiaRepository repository;

	public NoticiaImagemVinculoChecker(NoticiaRepository repository) {
		this.repository = Objects.requireNonNull(repository, "repository");
	}

	@Override
	public boolean possuiVinculoAtivo(Long imagemId) {
		return imagemId != null && repository.existeVinculoAtivoPorImagem(imagemId);
	}
}
