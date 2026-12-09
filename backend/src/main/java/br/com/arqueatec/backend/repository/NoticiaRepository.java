package br.com.arqueatec.backend.repository;

import br.com.arqueatec.backend.domain.noticia.EstadoEditorial;
import br.com.arqueatec.backend.domain.noticia.Noticia;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.EntityGraph.EntityGraphType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

/** Consultas paginadas de notícias, com visibilidade pública aplicada na origem. */
public interface NoticiaRepository extends JpaRepository<Noticia, Long> {

	/**
	 * Lista notícias que podem ser exibidas agora. O filtro de estado, exclusão
	 * lógica e data futura permanece na consulta para impedir vazamento acidental.
	 */
	@EntityGraph(attributePaths = { "imagem", "imagensConteudo.imagem" }, type = EntityGraphType.LOAD)
	@Query("""
			select noticia
			from Noticia noticia
			where noticia.estado = br.com.arqueatec.backend.domain.noticia.EstadoEditorial.PUBLICADO
			  and noticia.excluidoEm is null
			  and noticia.publicacao is not null
			  and noticia.publicacao <= :agora
			  and (:tag is null or :tag = '' or noticia.tag = :tag)
			  and (:consulta is null or :consulta = ''
			       or lower(noticia.titulo) like concat('%', lower(:consulta), '%')
			       or lower(noticia.resumo) like concat('%', lower(:consulta), '%')
			       or lower(noticia.conteudo) like concat('%', lower(:consulta), '%'))
			""")
	Page<Noticia> buscarPublicas(@Param("agora") Instant agora, @Param("consulta") String consulta,
			@Param("tag") String tag, Pageable pageable);

	/** Busca o detalhe público por slug aplicando as mesmas regras da listagem. */
	@EntityGraph(attributePaths = { "imagem", "imagensConteudo.imagem" }, type = EntityGraphType.LOAD)
	@Query("""
			select noticia
			from Noticia noticia
			where noticia.slug = :slug
			  and noticia.estado = br.com.arqueatec.backend.domain.noticia.EstadoEditorial.PUBLICADO
			  and noticia.excluidoEm is null
			  and noticia.publicacao is not null
			  and noticia.publicacao <= :agora
			""")
	Optional<Noticia> buscarPublicaPorSlug(@Param("slug") String slug, @Param("agora") Instant agora);

	/** Busca o detalhe público por UUID sem expor rascunhos, arquivados ou futuros. */
	@EntityGraph(attributePaths = { "imagem", "imagensConteudo.imagem" }, type = EntityGraphType.LOAD)
	@Query("""
			select noticia
			from Noticia noticia
			where noticia.publicId = :publicId
			  and noticia.estado = br.com.arqueatec.backend.domain.noticia.EstadoEditorial.PUBLICADO
			  and noticia.excluidoEm is null
			  and noticia.publicacao is not null
			  and noticia.publicacao <= :agora
			""")
	Optional<Noticia> buscarPublicaPorPublicId(@Param("publicId") UUID publicId, @Param("agora") Instant agora);

	/** Lista o backoffice com filtros editoriais e opção explícita de incluir excluídas. */
	@EntityGraph(attributePaths = { "imagem", "imagensConteudo.imagem" }, type = EntityGraphType.LOAD)
	@Query("""
			select noticia
			from Noticia noticia
			where (:estado is null or noticia.estado = :estado)
			  and (:incluirExcluidas = true or noticia.excluidoEm is null)
			  and (:tag is null or :tag = '' or noticia.tag = :tag)
			  and (:consulta is null or :consulta = ''
			       or lower(noticia.titulo) like concat('%', lower(:consulta), '%')
			       or lower(noticia.resumo) like concat('%', lower(:consulta), '%')
			       or lower(noticia.conteudo) like concat('%', lower(:consulta), '%'))
			""")
	Page<Noticia> buscarAdministrativas(@Param("estado") EstadoEditorial estado,
			@Param("consulta") String consulta, @Param("tag") String tag,
			@Param("incluirExcluidas") boolean incluirExcluidas, Pageable pageable);

	/** Consulta administrativa padrão, sem incluir notícias removidas logicamente. */
	default Page<Noticia> buscarAdministrativas(EstadoEditorial estado, String consulta, String tag,
			Pageable pageable) {
		return buscarAdministrativas(estado, consulta, tag, false, pageable);
	}

	/** Busca uma notícia administrativa por UUID, inclusive quando removida. */
	@EntityGraph(attributePaths = { "imagem", "imagensConteudo.imagem" }, type = EntityGraphType.LOAD)
	Optional<Noticia> findByPublicId(UUID publicId);

	/** Busca uma notícia administrativa ativa por UUID. */
	@EntityGraph(attributePaths = { "imagem", "imagensConteudo.imagem" }, type = EntityGraphType.LOAD)
	Optional<Noticia> findByPublicIdAndExcluidoEmIsNull(UUID publicId);

	Optional<Noticia> findBySlugAndExcluidoEmIsNull(String slug);

	/** Verifica colisão de slug somente entre notícias ativas. */
	boolean existsBySlugAndExcluidoEmIsNull(String slug);

	/** Verifica colisão de slug ignorando a própria notícia durante atualização. */
	boolean existsBySlugAndExcluidoEmIsNullAndPublicIdNot(String slug, UUID publicId);

	default boolean existeSlugAtivo(String slug) {
		return existsBySlugAndExcluidoEmIsNull(slug);
	}

	default boolean existeSlugAtivoExceto(String slug, UUID publicId) {
		return existsBySlugAndExcluidoEmIsNullAndPublicIdNot(slug, publicId);
	}

	/** Retorna vínculos de notícias não removidas logicamente para proteger a imagem. */
	@Query("""
			select case when count(noticia) > 0 then true else false end
			from Noticia noticia
			left join noticia.imagem capa
			where noticia.excluidoEm is null
			  and (capa.id = :imagemId
			       or exists (select 1 from NoticiaImagemConteudo vinculo
			                  where vinculo.noticia = noticia and vinculo.imagem.id = :imagemId))
			""")
	boolean existeVinculoAtivoPorImagem(@Param("imagemId") Long imagemId);

}
