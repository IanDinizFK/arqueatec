package br.com.arqueatec.backend.web.controller;

import br.com.arqueatec.backend.domain.auth.Usuario;
import br.com.arqueatec.backend.security.JwtService;
import br.com.arqueatec.backend.security.JwtProperties;
import br.com.arqueatec.backend.security.LoginRateLimitService;
import br.com.arqueatec.backend.service.AuthService;
import br.com.arqueatec.backend.service.RefreshTokenService;
import br.com.arqueatec.backend.web.dto.auth.LoginRequest;
import br.com.arqueatec.backend.web.dto.auth.LoginResponse;
import br.com.arqueatec.backend.web.dto.auth.LogoutRequest;
import br.com.arqueatec.backend.web.dto.auth.RefreshRequest;
import br.com.arqueatec.backend.web.dto.auth.TokenResponse;
import br.com.arqueatec.backend.web.dto.auth.UsuarioAuthResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import br.com.arqueatec.backend.repository.UsuarioRepository;

import java.time.Clock;
import java.time.Instant;

/** Endpoints de autenticação local; nenhuma entidade JPA é exposta na API. */
@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {

	private final AuthService authService;
	private final RefreshTokenService refreshTokenService;
	private final LoginRateLimitService rateLimitService;
	private final JwtService jwtService;
	private final JwtProperties jwtProperties;
	private final Clock clock;

	public AuthController(AuthService authService, RefreshTokenService refreshTokenService,
			LoginRateLimitService rateLimitService, JwtService jwtService, JwtProperties jwtProperties, Clock clock) {
		this.authService = authService;
		this.refreshTokenService = refreshTokenService;
		this.rateLimitService = rateLimitService;
		this.jwtService = jwtService;
		this.jwtProperties = jwtProperties;
		this.clock = clock;
	}

	@PostMapping("/login")
	@Operation(summary = "Autentica um administrador local")
	@ApiResponses({
			@ApiResponse(responseCode = "200", description = "Credenciais aceitas"),
			@ApiResponse(responseCode = "400", description = "Requisição inválida"),
			@ApiResponse(responseCode = "401", description = "Credenciais inválidas"),
			@ApiResponse(responseCode = "429", description = "Limite temporário excedido")
	})
	public ResponseEntity<LoginResponse> login(@Valid @RequestBody LoginRequest request) {
		Instant agora = clock.instant();
		rateLimitService.exigirPermissao(request.email(), agora);
		AuthService.AuthenticationResult result = authService.autenticar(request.email(), request.senha(), agora);
		rateLimitService.registrarSucesso(request.email());
		return ResponseEntity.ok(new LoginResponse(result.accessToken(), result.refreshToken(),
				result.accessExpiraEm(), result.refreshExpiraEm(), mapUsuario(result.usuario())));
	}

	@PostMapping("/refresh")
	@Operation(summary = "Rotaciona um refresh token")
	@ApiResponses({
			@ApiResponse(responseCode = "200", description = "Token rotacionado"),
			@ApiResponse(responseCode = "400", description = "Requisição inválida"),
			@ApiResponse(responseCode = "401", description = "Refresh inválido ou reutilizado")
	})
	public ResponseEntity<TokenResponse> refresh(@Valid @RequestBody RefreshRequest request) {
		Instant agora = clock.instant();
		RefreshTokenService.RotatedRefreshToken result = refreshTokenService.rotacionar(request.refreshToken(), agora);
		Instant accessExpiraEm = agora.plus(jwtProperties.accessTokenTtl());
		return ResponseEntity.ok(new TokenResponse(
				jwtService.emitirAccessToken(result.usuario(), agora),
				result.token(), accessExpiraEm, result.expiraEm()));
	}

	@PostMapping("/logout")
	@Operation(summary = "Revoga a família do refresh token")
	@SecurityRequirement(name = "bearerAuth")
	@ApiResponses({
			@ApiResponse(responseCode = "204", description = "Família revogada"),
			@ApiResponse(responseCode = "401", description = "Bearer ausente ou inválido"),
			@ApiResponse(responseCode = "403", description = "Usuário sem ADMIN")
	})
	public ResponseEntity<Void> logout(@Valid @RequestBody LogoutRequest request) {
		refreshTokenService.revogar(request.refreshToken(), clock.instant());
		return ResponseEntity.status(HttpStatus.NO_CONTENT).build();
	}

	private static UsuarioAuthResponse mapUsuario(Usuario usuario) {
		return new UsuarioAuthResponse(usuario.getPublicId(), usuario.getRoles().stream()
				.map(role -> role.getRole().name()).sorted().toList());
	}
}
