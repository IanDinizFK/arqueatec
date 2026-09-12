package br.com.arqueatec.backend.service.queimadas;

import br.com.arqueatec.backend.config.QueimadasProperties;
import br.com.arqueatec.backend.exception.QueimadasResponseLimitExceededException;
import br.com.arqueatec.backend.exception.QueimadasTileNotFoundException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.io.InputStream;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.Objects;

/**
 * Serviço de resolução e entrega de tiles vetoriais MVT pré-gerados da Malha IBGE 2024.
 * Aplica validação estrita de coordenadas Web Mercator contra path traversal e teto de 256 KiB (AC-007).
 */
@Service
public class GeometriaQueimadasService {
	private static final Logger log = LoggerFactory.getLogger(GeometriaQueimadasService.class);
	public static final String MIME_MVT = "application/vnd.mapbox-vector-tile";
	private static final String BASE_RESOURCE_PATH = "queimadas/ibge-2024/";

	private final QueimadasProperties properties;

	public GeometriaQueimadasService(QueimadasProperties properties) {
		this.properties = Objects.requireNonNull(properties, "properties");
	}

	public record TileMvt(
			byte[] conteudo,
			String etag,
			String contentType
	) {
	}

	/**
	 * Carrega o tile MVT correspondente aos índices Web Mercator z/x/y.
	 *
	 * @param z nível de zoom (0 a 14).
	 * @param x coordenada X da pirâmide (0 a 2^z - 1).
	 * @param y coordenada Y da pirâmide (0 a 2^z - 1).
	 * @return conteúdo binário e ETag do tile.
	 */
	public TileMvt obterTile(int z, int x, int y) {
		validarCoordenadasTile(z, x, y);

		String caminhoRecurso = BASE_RESOURCE_PATH + z + "/" + x + "/" + y + ".mvt";
		ClassPathResource recurso = new ClassPathResource(caminhoRecurso);

		if (!recurso.exists()) {
			log.debug("Tile MVT não encontrado no classpath: {}", caminhoRecurso);
			throw new QueimadasTileNotFoundException(z, x, y);
		}

		byte[] bytes;
		try (InputStream is = recurso.getInputStream()) {
			bytes = is.readAllBytes();
		} catch (IOException e) {
			log.error("Erro de I/O ao ler tile MVT: {}", caminhoRecurso, e);
			throw new QueimadasTileNotFoundException(z, x, y);
		}

		long limiteBytes = properties.limits().maxMvtBytes();
		if (bytes.length > limiteBytes) {
			throw new QueimadasResponseLimitExceededException(
					"Tile MVT excedeu o limite máximo contratual de " + limiteBytes + " bytes: " + bytes.length);
		}

		String etag = gerarEtag(bytes);
		return new TileMvt(bytes, etag, MIME_MVT);
	}

	private void validarCoordenadasTile(int z, int x, int y) {
		int maxZoom = properties.limits().maxZoom();
		if (z < 0 || z > maxZoom) {
			throw new IllegalArgumentException("Zoom de geometria deve estar entre 0 e " + maxZoom + ": " + z);
		}

		long maxCoord = (1L << z);
		if (x < 0 || x >= maxCoord) {
			throw new IllegalArgumentException("Coordenada X inválida para zoom " + z + ": " + x);
		}
		if (y < 0 || y >= maxCoord) {
			throw new IllegalArgumentException("Coordenada Y inválida para zoom " + z + ": " + y);
		}
	}

	private String gerarEtag(byte[] bytes) {
		try {
			MessageDigest digest = MessageDigest.getInstance("SHA-256");
			byte[] hash = digest.digest(bytes);
			return "\"" + HexFormat.of().formatHex(hash) + "\"";
		} catch (NoSuchAlgorithmException e) {
			throw new IllegalStateException("Algoritmo SHA-256 indisponível", e);
		}
	}
}
