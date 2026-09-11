package br.com.arqueatec.backend.repository;

import br.com.arqueatec.backend.domain.colaborador.Colaborador;
import br.com.arqueatec.backend.domain.noticia.EstadoEditorial;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;
import java.util.UUID;

/** Consultas paginadas de colaboradores, com visibilidade pública aplicada na origem. */
public interface ColaboradorRepository extends JpaRepository<Colaborador, Long> {

	/** Lista somente perfis publicados, autorizados e não excluídos logicamente. */
	@EntityGraph(attributePaths = "imagem")
	@Query("""
			select colaborador
			from Colaborador colaborador
			where colaborador.estado = br.com.arqueatec.backend.domain.noticia.EstadoEditorial.PUBLICADO
			  and colaborador.publicacaoAutorizada = true
			  and colaborador.excluidoEm is null
			  and (:consulta is null or :consulta = ''
			       or lower(colaborador.nome) like concat('%', lower(:consulta), '%')
			       or lower(colaborador.funcao) like concat('%', lower(:consulta), '%')
			       or lower(colaborador.credenciais) like concat('%', lower(:consulta), '%')
			       or lower(colaborador.biografia) like concat('%', lower(:consulta), '%'))
			""")
	Page<Colaborador> buscarPublicas(@Param("consulta") String consulta, Pageable pageable);

	/** Busca o detalhe público por slug mantendo o mesmo gate da listagem. */
	@EntityGraph(attributePaths = "imagem")
	@Query("""
			select colaborador
			from Colaborador colaborador
			where colaborador.slug = :slug
			  and colaborador.estado = br.com.arqueatec.backend.domain.noticia.EstadoEditorial.PUBLICADO
			  and colaborador.publicacaoAutorizada = true
			  and colaborador.excluidoEm is null
			""")
	Optional<Colaborador> buscarPublicaPorSlug(@Param("slug") String slug);

	/** Busca o detalhe público por UUID sem expor perfis não autorizados. */
	@EntityGraph(attributePaths = "imagem")
	@Query("""
			select colaborador
			from Colaborador colaborador
			where colaborador.publicId = :publicId
			  and colaborador.estado = br.com.arqueatec.backend.domain.noticia.EstadoEditorial.PUBLICADO
			  and colaborador.publicacaoAutorizada = true
			  and colaborador.excluidoEm is null
			""")
	Optional<Colaborador> buscarPublicaPorPublicId(@Param("publicId") UUID publicId);

	/** Lista o backoffice com filtro editorial e opção explícita de incluir excluídos. */
	@EntityGraph(attributePaths = "imagem")
	@Query("""
			select colaborador
			from Colaborador colaborador
			where (:estado is null or colaborador.estado = :estado)
			  and (:incluirExcluidas = true or colaborador.excluidoEm is null)
			  and (:consulta is null or :consulta = ''
			       or lower(colaborador.nome) like concat('%', lower(:consulta), '%')
			       or lower(colaborador.funcao) like concat('%', lower(:consulta), '%')
			       or lower(colaborador.credenciais) like concat('%', lower(:consulta), '%')
			       or lower(colaborador.biografia) like concat('%', lower(:consulta), '%'))
			""")
	Page<Colaborador> buscarAdministrativas(@Param("estado") EstadoEditorial estado,
			@Param("consulta") String consulta, @Param("incluirExcluidas") boolean incluirExcluidas,
			Pageable pageable);

	/** Consulta administrativa padrão, sem incluir colaboradores removidos. */
	default Page<Colaborador> buscarAdministrativas(EstadoEditorial estado, String consulta,
			Pageable pageable) {
		return buscarAdministrativas(estado, consulta, false, pageable);
	}

	/** Busca colaborador administrativo por UUID, inclusive quando removido. */
	@EntityGraph(attributePaths = "imagem")
	Optional<Colaborador> findByPublicId(UUID publicId);

	/** Busca colaborador administrativo ativo por UUID. */
	@EntityGraph(attributePaths = "imagem")
	Optional<Colaborador> findByPublicIdAndExcluidoEmIsNull(UUID publicId);

	Optional<Colaborador> findBySlugAndExcluidoEmIsNull(String slug);

	/** Verifica colisão de slug somente entre colaboradores ativos. */
	boolean existsBySlugAndExcluidoEmIsNull(String slug);

	/** Verifica colisão ignorando o próprio colaborador na atualização. */
	boolean existsBySlugAndExcluidoEmIsNullAndPublicIdNot(String slug, UUID publicId);

	default boolean existeSlugAtivo(String slug) {
		return existsBySlugAndExcluidoEmIsNull(slug);
	}

	default boolean existeSlugAtivoExceto(String slug, UUID publicId) {
		return existsBySlugAndExcluidoEmIsNullAndPublicIdNot(slug, publicId);
	}

	/** Retorna vínculos ativos para impedir remoção de imagem em uso. */
	@Query("""
			select case when count(colaborador) > 0 then true else false end
			from Colaborador colaborador
			where colaborador.imagem.id = :imagemId
			  and colaborador.excluidoEm is null
			""")
	boolean existeVinculoAtivoPorImagem(@Param("imagemId") Long imagemId);
}
