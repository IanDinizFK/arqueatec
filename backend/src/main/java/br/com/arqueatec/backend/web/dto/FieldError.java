package br.com.arqueatec.backend.web.dto;

/** Erro de validação associado a um campo de entrada. */
public record FieldError(String field, String message) {
}
