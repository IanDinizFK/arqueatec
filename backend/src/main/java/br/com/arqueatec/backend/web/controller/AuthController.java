package br.com.arqueatec.backend.web.controller;

import br.com.arqueatec.backend.domain.auth.Usuario;
import br.com.arqueatec.backend.observability.OperationalMetrics;
import br.com.arqueatec.backend.security.InvalidRefreshTokenException;
import br.com.arqueatec.backend.security.JwtProperties;
import br.com.arqueatec.backend.security.JwtService;
import br.com.arqueatec.backend.security.LoginRateLimitService;
import br.com.arqueatec.backend.security.RefreshCookieFactory;
import br.com.arqueatec.backend.service.AuthService;
import br.com.arqueatec.backend.service.RefreshTokenService;
import br.com.arqueatec.backend.web.dto.auth.LoginRequest;
import br.com.arqueatec.backend.web.dto.auth.LoginResponse;
import br.com.arqueatec.backend.web.dto.auth.TokenResponse;
import br.com.arqueatec.backend.web.dto.auth.UsuarioAuthResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.enums.ParameterIn;
import io.swagger.v3.oas.annotations.headers.Header;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.util.WebUtils;

import java.time.Clock;
import java.time.Instant;

/**
 * Endpoints de autenticação local; nenhuma entidade JPA é exposta na API.
 * O refresh token trafega exclusivamente no cookie {@code HttpOnly} (spec 025).
 * {@code /refresh} e {@code /logout} são protegidos contra CSRF pelo {@code AuthCsrfFilter}.
 */
@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {

	private final AuthService authService;
	private final RefreshTokenService refreshTokenService;
	private final LoginRateLimitService rateLimitService;
	private final JwtService jwtService;
	private final JwtProperties jwtProperties;
	private final RefreshCookieFactory cookieFactory;
	private final OperationalMetrics metrics;
	private final Clock clock;

	public AuthController(AuthService authService, RefreshTokenService refreshTokenService,
			LoginRateLimitService rateLimitService, JwtService jwtService, JwtProperties jwtProperties,
			RefreshCookieFactory cookieFactory, OperationalMetrics metrics, Clock clock) {
		this.authService = authService;
		this.refreshTokenService = refreshTokenService;
		this.rateLimitService = rateLimitService;
		this.jwtService = jwtService;
		this.jwtProperties = jwtProperties;
		this.cookieFactory = cookieFactory;
		this.metrics = metrics;
		this.clock = clock;
	}

	@PostMapping("/login")
	@Operation(summary = "Autentica um administrador local",
			description = "Devolve o access token no corpo e o refresh token no cookie HttpOnly `arq_refresh`.")
	@ApiResponses({
			@ApiResponse(responseCode = "200", description = "Credenciais aceitas",
					headers = @Header(name = HttpHeaders.SET_COOKIE,
							description = "arq_refresh; HttpOnly; Secure; SameSite=Strict; Path=/api/v1/auth")),
			@ApiResponse(responseCode = "400", description = "Requisição inválida"),
			@ApiResponse(responseCode = "401", description = "Credenciais inválidas"),
			@ApiResponse(responseCode = "429", description = "Limite temporário excedido")
	})
	public ResponseEntity<LoginResponse> login(@Valid @RequestBody LoginRequest request) {
		Instant agora = clock.instant();
		rateLimitService.exigirPermissao(request.email(), agora);
		AuthService.AuthenticationResult result = authService.autenticar(request.email(), request.senha(), agora);
		rateLimitService.registrarSucesso(request.email());
		return ResponseEntity.ok()
				.header(HttpHeaders.SET_COOKIE,
						cookieFactory.emitir(result.refreshToken(), result.refreshExpiraEm(), agora).toString())
				.body(new LoginResponse(result.accessToken(), result.accessExpiraEm(), mapUsuario(result.usuario())));
	}

	@PostMapping("/refresh")
	@Operation(summary = "Rotaciona o refresh token do cookie",
			description = "Exige o cookie `arq_refresh`, `Origin` permitido e o cabeçalho `X-Arqueatec-Csrf: 1`.")
	@Parameter(in = ParameterIn.HEADER, name = "X-Arqueatec-Csrf", required = true, example = "1")
	@ApiResponses({
			@ApiResponse(responseCode = "200", description = "Token rotacionado; novo refresh no cookie"),
			@ApiResponse(responseCode = "401", description = "Refresh ausente, expirado ou reutilizado"),
			@ApiResponse(responseCode = "403", description = "Origem ou cabeçalho CSRF inválido")
	})
	public ResponseEntity<TokenResponse> refresh(HttpServletRequest request, HttpServletResponse response) {
		Instant agora = clock.instant();
		String token = lerCookie(request);
		if (token == null) {
			metrics.authRefreshInvalid();
			response.addHeader(HttpHeaders.SET_COOKIE, cookieFactory.limpar().toString());
			throw new InvalidRefreshTokenException();
		}
		RefreshTokenService.RotatedRefreshToken result;
		try {
			result = refreshTokenService.rotacionar(token, agora);
		} catch (InvalidRefreshTokenException exception) {
			metrics.authRefreshInvalid();
			response.addHeader(HttpHeaders.SET_COOKIE, cookieFactory.limpar().toString());
			throw exception;
		}
		metrics.authRefreshSuccess();
		Instant accessExpiraEm = agora.plus(jwtProperties.accessTokenTtl());
		return ResponseEntity.ok()
				.header(HttpHeaders.SET_COOKIE, cookieFactory.emitir(result.token(), result.expiraEm(), agora).toString())
				.body(new TokenResponse(jwtService.emitirAccessToken(result.usuario(), agora), accessExpiraEm,
						mapUsuario(result.usuario())));
	}

	@PostMapping("/logout")
	@Operation(summary = "Revoga a família do refresh token do cookie",
			description = "Idempotente; funciona mesmo com access token expirado. Exige proteção CSRF.")
	@Parameter(in = ParameterIn.HEADER, name = "X-Arqueatec-Csrf", required = true, example = "1")
	@ApiResponses({
			@ApiResponse(responseCode = "204", description = "Família revogada e cookie removido"),
			@ApiResponse(responseCode = "403", description = "Origem ou cabeçalho CSRF inválido")
	})
	public ResponseEntity<Void> logout(HttpServletRequest request) {
		String token = lerCookie(request);
		if (token != null) {
			refreshTokenService.revogar(token, clock.instant());
		}
		metrics.authLogout();
		return ResponseEntity.status(HttpStatus.NO_CONTENT)
				.header(HttpHeaders.SET_COOKIE, cookieFactory.limpar().toString())
				.build();
	}

	private String lerCookie(HttpServletRequest request) {
		var cookie = WebUtils.getCookie(request, cookieFactory.nome());
		if (cookie == null || cookie.getValue() == null || cookie.getValue().isBlank()) {
			return null;
		}
		return cookie.getValue();
	}

	private static UsuarioAuthResponse mapUsuario(Usuario usuario) {
		return new UsuarioAuthResponse(usuario.getPublicId(), usuario.getRoles().stream()
				.map(role -> role.getRole().name()).sorted().toList());
	}
}
