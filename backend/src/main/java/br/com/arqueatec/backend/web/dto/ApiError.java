package br.com.arqueatec.backend.web.dto;

import java.time.Instant;
import java.util.List;

/** Representação imutável dos metadados expostos nas respostas de erro. */
public record ApiError(
		String code,
		String message,
		Instant timestamp,
		String path,
		String correlationId,
		List<FieldError> fieldErrors) {

	public ApiError {
		fieldErrors = fieldErrors == null ? List.of() : List.copyOf(fieldErrors);
	}
}
