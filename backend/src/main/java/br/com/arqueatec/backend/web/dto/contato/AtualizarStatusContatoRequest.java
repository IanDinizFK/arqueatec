package br.com.arqueatec.backend.web.dto.contato; import br.com.arqueatec.backend.domain.contato.StatusAtendimento; import jakarta.validation.constraints.*;
public record AtualizarStatusContatoRequest(@NotNull StatusAtendimento status,@NotNull @PositiveOrZero Long versao) {}
