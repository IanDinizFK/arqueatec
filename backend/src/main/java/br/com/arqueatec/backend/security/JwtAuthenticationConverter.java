package br.com.arqueatec.backend.security;

import br.com.arqueatec.backend.domain.auth.Role;
import org.springframework.core.convert.converter.Converter;
import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.stereotype.Component;

import java.util.Collection;
import java.util.List;
import java.util.Objects;

/** Converte somente roles do domínio em authorities Spring, sem confiar em valores arbitrários. */
@Component
public class JwtAuthenticationConverter implements Converter<Jwt, AbstractAuthenticationToken> {

	@Override
	public AbstractAuthenticationToken convert(Jwt jwt) {
		Objects.requireNonNull(jwt, "jwt");
		return new JwtAuthenticationToken(jwt, authorities(jwt), jwt.getSubject());
	}

	private static List<SimpleGrantedAuthority> authorities(Jwt jwt) {
		Object claim = jwt.getClaims().get("roles");
		if (!(claim instanceof Collection<?> values)) {
			return List.of();
		}
		return values.stream()
				.filter(String.class::isInstance)
				.map(String.class::cast)
				.map(JwtAuthenticationConverter::authorityFor)
				.filter(Objects::nonNull)
				.map(SimpleGrantedAuthority::new)
				.toList();
	}

	private static String authorityFor(String value) {
		try {
			return "ROLE_" + Role.valueOf(value).name();
		} catch (IllegalArgumentException exception) {
			return null;
		}
	}
}
