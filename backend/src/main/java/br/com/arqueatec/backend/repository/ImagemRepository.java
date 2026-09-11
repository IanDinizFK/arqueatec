package br.com.arqueatec.backend.repository;

import br.com.arqueatec.backend.domain.imagem.Imagem;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

/** Persistência de metadados de imagens com leituras pública e administrativa distintas. */
public interface ImagemRepository extends JpaRepository<Imagem, Long> {

	/**
	 * Busca somente uma imagem disponível para entrega pública.
	 *
	 * @param publicId identificador público da imagem
	 * @return imagem não excluída, quando existir
	 */
	Optional<Imagem> findByPublicIdAndExcluidoEmIsNull(UUID publicId);

	/**
	 * Busca metadados por identificador para uso administrativo, incluindo imagens excluídas.
	 *
	 * @param publicId identificador público da imagem
	 * @return imagem encontrada, independentemente do estado de exclusão
	 */
	Optional<Imagem> findByPublicId(UUID publicId);
}
