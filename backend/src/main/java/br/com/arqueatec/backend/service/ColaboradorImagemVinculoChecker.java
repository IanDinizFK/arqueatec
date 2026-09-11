package br.com.arqueatec.backend.service;

import br.com.arqueatec.backend.repository.ColaboradorRepository;
import org.springframework.stereotype.Component;

import java.util.Objects;

/** Implementa a porta de vínculo de imagem sem acoplar imagens ao domínio editorial. */
@Component
public final class ColaboradorImagemVinculoChecker implements ImagemVinculoAtivoChecker {

	private final ColaboradorRepository repository;

	public ColaboradorImagemVinculoChecker(ColaboradorRepository repository) {
		this.repository = Objects.requireNonNull(repository, "repository");
	}

	@Override
	public boolean possuiVinculoAtivo(Long imagemId) {
		return imagemId != null && repository.existeVinculoAtivoPorImagem(imagemId);
	}
}
