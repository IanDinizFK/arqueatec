package br.com.arqueatec.backend.web.dto.colaborador;

import org.springframework.data.domain.Page;

import java.util.List;
import java.util.Objects;

/** Envelope paginado tipado para projeções públicas ou administrativas. */
public record ColaboradorPageResponse<T>(
		List<T> content,
		int page,
		int size,
		long totalElements,
		int totalPages,
		boolean first,
		boolean last) {

	public ColaboradorPageResponse {
		content = content == null ? List.of() : List.copyOf(content);
		if (page < 0) {
			throw new IllegalArgumentException("page não pode ser negativa");
		}
		if (size < 1) {
			throw new IllegalArgumentException("size deve ser positivo");
		}
		if (totalElements < 0 || totalPages < 0) {
			throw new IllegalArgumentException("metadados de paginação inválidos");
		}
	}

	/** Converte uma página do Spring sem expor entidades no contrato HTTP. */
	public static <T> ColaboradorPageResponse<T> from(Page<T> page) {
		Page<T> safePage = Objects.requireNonNull(page, "page");
		return new ColaboradorPageResponse<>(safePage.getContent(), safePage.getNumber(), safePage.getSize(),
				safePage.getTotalElements(), safePage.getTotalPages(), safePage.isFirst(), safePage.isLast());
	}
}
