package br.com.arqueatec.backend.service;

import br.com.arqueatec.backend.domain.auth.RefreshToken;
import br.com.arqueatec.backend.domain.auth.Usuario;
import br.com.arqueatec.backend.repository.RefreshTokenRepository;
import br.com.arqueatec.backend.security.AuthProperties;
import br.com.arqueatec.backend.security.InvalidRefreshTokenException;
import br.com.arqueatec.backend.security.JwtProperties;
import org.springframework.stereotype.Service;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;
import java.util.Objects;
import java.util.UUID;

/** Rotação transacional e revogação familiar de refresh tokens opacos. */
@Service
public class RefreshTokenService {

	private static final int TOKEN_BYTES = 32;

	private final RefreshTokenRepository repository;
	private final AuthProperties authProperties;
	private final JwtProperties jwtProperties;
	private final SecureRandom secureRandom;

	@Autowired
	public RefreshTokenService(RefreshTokenRepository repository, AuthProperties authProperties,
			JwtProperties jwtProperties) {
		this(repository, authProperties, jwtProperties, new SecureRandom());
	}

	RefreshTokenService(RefreshTokenRepository repository, AuthProperties authProperties,
			JwtProperties jwtProperties, SecureRandom secureRandom) {
		this.repository = Objects.requireNonNull(repository, "repository");
		this.authProperties = Objects.requireNonNull(authProperties, "authProperties");
		this.jwtProperties = Objects.requireNonNull(jwtProperties, "jwtProperties");
		this.secureRandom = Objects.requireNonNull(secureRandom, "secureRandom");
	}

	@Transactional
	public IssuedRefreshToken emitir(Usuario usuario, Instant agora) {
		Objects.requireNonNull(usuario, "usuario");
		Objects.requireNonNull(agora, "agora");
		return emitirNaFamilia(usuario, UUID.randomUUID(), agora);
	}

	@Transactional(noRollbackFor = InvalidRefreshTokenException.class)
	public RotatedRefreshToken rotacionar(String tokenEmTexto, Instant agora) {
		Objects.requireNonNull(agora, "agora");
		String hash = hashToken(tokenEmTexto);
		RefreshToken atual = repository.findByTokenHash(hash).orElseThrow(InvalidRefreshTokenException::new);
		if (!atual.podeSerConsumido(agora)) {
			revogarFamilia(atual.getFamilia(), agora, "REUSO_OU_TOKEN_INVALIDO");
			throw new InvalidRefreshTokenException();
		}
		atual.marcarComoUtilizado(agora);
		IssuedRefreshToken novo = emitirNaFamilia(atual.getUsuario(), atual.getFamilia(), agora);
		return new RotatedRefreshToken(atual.getUsuario(), novo.token(), novo.expiraEm(), novo.familia());
	}

	@Transactional
	public void revogar(String tokenEmTexto, Instant agora) {
		if (tokenEmTexto == null || tokenEmTexto.isBlank()) {
			return;
		}
		RefreshToken atual = repository.findByTokenHash(hashToken(tokenEmTexto)).orElse(null);
		if (atual != null) {
			revogarFamilia(atual.getFamilia(), agora, "LOGOUT");
		}
	}

	public static String hashToken(String tokenEmTexto) {
		if (tokenEmTexto == null || tokenEmTexto.isBlank()) {
			throw new InvalidRefreshTokenException();
		}
		try {
			byte[] digest = MessageDigest.getInstance("SHA-256")
					.digest(tokenEmTexto.getBytes(StandardCharsets.UTF_8));
			StringBuilder result = new StringBuilder(digest.length * 2);
			for (byte value : digest) {
				result.append(Character.forDigit((value >>> 4) & 0x0f, 16));
				result.append(Character.forDigit(value & 0x0f, 16));
			}
			return result.toString();
		} catch (NoSuchAlgorithmException exception) {
			throw new IllegalStateException("SHA-256 indisponível", exception);
		}
	}

	private IssuedRefreshToken emitirNaFamilia(Usuario usuario, UUID familia, Instant agora) {
		byte[] bytes = new byte[TOKEN_BYTES];
		secureRandom.nextBytes(bytes);
		String token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
		Instant expiraEm = agora.plus(jwtProperties.refreshTokenTtl());
		RefreshToken entity = RefreshToken.criar(usuario, hashToken(token), familia, expiraEm);
		repository.save(entity);
		return new IssuedRefreshToken(token, expiraEm, familia);
	}

	private void revogarFamilia(UUID familia, Instant agora, String motivo) {
		repository.revogarFamilia(familia, agora, motivo);
	}

	public record IssuedRefreshToken(String token, Instant expiraEm, UUID familia) {
		public IssuedRefreshToken {
			Objects.requireNonNull(token, "token");
			Objects.requireNonNull(expiraEm, "expiraEm");
			Objects.requireNonNull(familia, "familia");
		}
	}

	public record RotatedRefreshToken(Usuario usuario, String token, Instant expiraEm, UUID familia) {
		public RotatedRefreshToken {
			Objects.requireNonNull(usuario, "usuario");
			Objects.requireNonNull(token, "token");
			Objects.requireNonNull(expiraEm, "expiraEm");
			Objects.requireNonNull(familia, "familia");
		}
	}
}
