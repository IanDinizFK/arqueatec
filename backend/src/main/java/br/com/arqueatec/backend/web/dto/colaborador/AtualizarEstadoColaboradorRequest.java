package br.com.arqueatec.backend.web.dto.colaborador;

import br.com.arqueatec.backend.domain.noticia.EstadoEditorial;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;

/** Mudança explícita de estado editorial protegida pela versão lida pelo administrador. */
public record AtualizarEstadoColaboradorRequest(
		@NotNull EstadoEditorial estado,
		@NotNull @PositiveOrZero Long versao) {
}
