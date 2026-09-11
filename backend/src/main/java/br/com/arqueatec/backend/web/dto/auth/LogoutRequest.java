package br.com.arqueatec.backend.web.dto.auth;

import jakarta.validation.constraints.NotBlank;

/** Refresh token opaco cuja família deve ser revogada no logout. */
public record LogoutRequest(@NotBlank String refreshToken) {
}
