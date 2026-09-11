package br.com.arqueatec.backend.storage;

import java.io.IOException;
import java.io.InputStream;
import java.util.UUID;

/** Porta de armazenamento de bytes de imagens sem expor caminhos do filesystem. */
public interface ImageStorage {

	/**
	 * Gera a chave física determinística a partir do identificador público e da extensão validada.
	 *
	 * @param publicId identificador público gerado pelo backend
	 * @param extension extensão normalizada, sem ponto
	 * @return chave física segura, por exemplo {@code uuid.webp}
	 */
	String generateStorageKey(UUID publicId, String extension);

	/**
	 * Escreve bytes em arquivo temporário dentro da raiz configurada.
	 *
	 * @param storageKey chave física final gerada pelo backend
	 * @param content bytes da imagem
	 * @return handle opaco para promoção ou descarte
	 * @throws IOException quando a escrita não puder ser concluída
	 */
	PreparedImage writeTemporary(String storageKey, InputStream content) throws IOException;

	/**
	 * Promove o arquivo temporário para a chave final.
	 *
	 * @param prepared handle retornado por {@link #writeTemporary(String, InputStream)}
	 * @throws IOException quando a promoção não puder ser concluída
	 */
	void promote(PreparedImage prepared) throws IOException;

	/**
	 * Abre os bytes de uma imagem pela chave física final.
	 *
	 * @param storageKey chave física gerada pelo backend
	 * @return stream dos bytes; o chamador deve fechá-lo
	 * @throws IOException quando a imagem não puder ser lida
	 */
	InputStream read(String storageKey) throws IOException;

	/**
	 * Remove uma imagem pela chave física final; a operação é idempotente.
	 *
	 * @param storageKey chave física gerada pelo backend
	 * @throws IOException quando a remoção não puder ser concluída
	 */
	void delete(String storageKey) throws IOException;

	/**
	 * Descarta um arquivo temporário que não será promovido.
	 *
	 * @param prepared handle retornado por {@link #writeTemporary(String, InputStream)}
	 * @throws IOException quando o descarte não puder ser concluído
	 */
	void discard(PreparedImage prepared) throws IOException;

	/** Handle sem caminhos do sistema, usado para concluir ou compensar uma escrita. */
	record PreparedImage(String storageKey, String temporaryKey) {
		public PreparedImage {
			if (storageKey == null || storageKey.isBlank()) {
				throw new IllegalArgumentException("storageKey obrigatória");
			}
			if (temporaryKey == null || temporaryKey.isBlank()) {
				throw new IllegalArgumentException("temporaryKey obrigatória");
			}
		}
	}
}
