package br.com.arqueatec.backend.repository;

import br.com.arqueatec.backend.domain.auth.RefreshToken;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/** Persistência de refresh tokens usando somente hashes e operações concorrentes protegidas. */
public interface RefreshTokenRepository extends JpaRepository<RefreshToken, Long> {

	@Lock(LockModeType.PESSIMISTIC_WRITE)
	@EntityGraph(attributePaths = {"usuario", "usuario.roles"})
	Optional<RefreshToken> findByTokenHash(String tokenHash);

	@Lock(LockModeType.PESSIMISTIC_WRITE)
	List<RefreshToken> findAllByFamiliaAndRevogadoEmIsNull(UUID familia);

	@Lock(LockModeType.PESSIMISTIC_WRITE)
	List<RefreshToken> findAllByFamilia(UUID familia);

	@Modifying(clearAutomatically = true, flushAutomatically = true)
	@Query("update RefreshToken token set token.revogadoEm = :quando, token.motivoRevogacao = :motivo "
			+ "where token.familia = :familia and token.revogadoEm is null")
	int revogarFamilia(@Param("familia") UUID familia, @Param("quando") Instant quando,
			@Param("motivo") String motivo);
}
