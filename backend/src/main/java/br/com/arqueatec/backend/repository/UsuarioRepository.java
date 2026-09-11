package br.com.arqueatec.backend.repository;

import br.com.arqueatec.backend.domain.auth.Usuario;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

/** Persistência de usuários administrativos com consulta de autenticação sem N+1. */
public interface UsuarioRepository extends JpaRepository<Usuario, Long> {

	@EntityGraph(attributePaths = "roles")
	Optional<Usuario> findByEmailAndAtivoIsTrueAndExcluidoEmIsNull(String email);

	Optional<Usuario> findByPublicIdAndAtivoIsTrueAndExcluidoEmIsNull(UUID publicId);

	boolean existsByEmail(String email);
}
