package br.com.arqueatec.backend.web.dto.auth;

import jakarta.validation.constraints.NotBlank;

/** Refresh token opaco enviado para rotação. */
public record RefreshRequest(@NotBlank String refreshToken) {
}
