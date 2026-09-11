package br.com.arqueatec.backend.service;

import br.com.arqueatec.backend.exception.NoticiaPaginacaoInvalidaException;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Component;

import java.util.Map;
import java.util.Objects;
import java.util.Set;

/** Centraliza os limites e a allowlist de ordenação dos endpoints de notícia. */
@Component
public final class NoticiaPagePolicy {

	public static final int DEFAULT_PAGE = 0;
	public static final int DEFAULT_PAGE_SIZE = 20;
	public static final int MAX_PAGE_SIZE = 100;
	public static final String DEFAULT_SORT = "publicacao,desc";

	private static final Map<String, String> ALLOWED_SORT_FIELDS = Map.of(
			"publicacao", "publicacao",
			"titulo", "titulo",
			"tag", "tag",
			"slug", "slug",
			"ordem", "ordem",
			"criado", "criadoEm",
			"criadoEm", "criadoEm",
			"atualizado", "atualizadoEm",
			"atualizadoEm", "atualizadoEm");

	private static final Set<String> DIRECTIONS = Set.of("asc", "desc");

	/**
	 * Cria um {@link Pageable} seguro para o repositório a partir dos parâmetros HTTP.
	 * Valores ausentes recebem página zero, vinte itens e publicação descendente.
	 */
	public Pageable pageable(Integer page, Integer size, String sort) {
		int safePage = page == null ? DEFAULT_PAGE : page;
		int safeSize = size == null ? DEFAULT_PAGE_SIZE : size;
		if (safePage < 0 || safeSize < 1 || safeSize > MAX_PAGE_SIZE) {
			throw new NoticiaPaginacaoInvalidaException();
		}
		return PageRequest.of(safePage, safeSize, sort(sort));
	}

	/** Nome alternativo em português para uso por controllers e testes de contrato. */
	public Pageable criar(Integer page, Integer size, String sort) {
		return pageable(page, size, sort);
	}

	/** Retorna a ordenação validada contra a allowlist de propriedades persistidas. */
	public Sort sort(String sort) {
		String valor = sort == null || sort.isBlank() ? DEFAULT_SORT : sort.trim();
		String[] partes = valor.split(",", -1);
		if (partes.length < 1 || partes.length > 2 || partes[0].isBlank()) {
			throw new NoticiaPaginacaoInvalidaException();
		}
		String propriedade = ALLOWED_SORT_FIELDS.get(partes[0]);
		if (propriedade == null) {
			throw new NoticiaPaginacaoInvalidaException();
		}
		String direcao = partes.length == 2 ? partes[1].trim().toLowerCase(java.util.Locale.ROOT) : "desc";
		if (!DIRECTIONS.contains(direcao)) {
			throw new NoticiaPaginacaoInvalidaException();
		}
		Sort.Direction direction = "asc".equals(direcao) ? Sort.Direction.ASC : Sort.Direction.DESC;
		return Sort.by(direction, Objects.requireNonNull(propriedade, "propriedade"));
	}

	/** Campos externos aceitos, úteis para documentação e testes sem expor o mapa interno. */
	public Set<String> camposOrdenacaoPermitidos() {
		return Set.copyOf(ALLOWED_SORT_FIELDS.keySet());
	}
}
