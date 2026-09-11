package br.com.arqueatec.backend.service;

import br.com.arqueatec.backend.exception.ContatoRejeitadoException;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Component;

@Component
public class ContatoPagePolicy {
	public Pageable pageable(Integer page, Integer size) {
		int resolvedPage = page == null ? 0 : page;
		int resolvedSize = size == null ? 20 : size;
		if (resolvedPage < 0 || resolvedSize < 1 || resolvedSize > 100) throw new ContatoRejeitadoException();
		return PageRequest.of(resolvedPage, resolvedSize, Sort.by(Sort.Direction.DESC, "criadoEm"));
	}
}
