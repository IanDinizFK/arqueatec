package br.com.arqueatec.backend.web.dto.auth;

import java.util.List;
import java.util.Objects;
import java.util.UUID;

/** Projeção pública mínima do usuário autenticado, sem credencial ou e-mail. */
public record UsuarioAuthResponse(UUID publicId, List<String> roles) {

	public UsuarioAuthResponse {
		Objects.requireNonNull(publicId, "publicId");
		roles = roles == null ? List.of() : List.copyOf(roles);
	}
}
