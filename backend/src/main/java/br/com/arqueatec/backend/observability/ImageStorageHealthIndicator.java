package br.com.arqueatec.backend.observability;

import br.com.arqueatec.backend.config.ImageStorageProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.health.contributor.Health;
import org.springframework.boot.health.contributor.HealthIndicator;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.nio.ByteBuffer;
import java.nio.channels.FileChannel;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.util.Objects;

/** Verifica a disponibilidade de escrita do volume sem expor a raiz configurada. */
@Component
public class ImageStorageHealthIndicator implements HealthIndicator {
	private static final Logger log = LoggerFactory.getLogger(ImageStorageHealthIndicator.class);
	private static final byte[] SENTINEL = new byte[] {'o', 'k'};

	private final Path root;

	public ImageStorageHealthIndicator(ImageStorageProperties properties) {
		this.root = Objects.requireNonNull(properties, "properties").root().toAbsolutePath().normalize();
	}

	@Override
	public Health health() {
		Path sentinel = null;
		boolean available = false;
		try {
			Files.createDirectories(root);
			sentinel = Files.createTempFile(root, ".imagem-health-", ".tmp");
			try (FileChannel channel = FileChannel.open(sentinel, StandardOpenOption.WRITE)) {
				channel.write(ByteBuffer.wrap(SENTINEL));
				try {
					channel.force(true);
				} catch (UnsupportedOperationException ignored) {
					// Providers sem fsync continuam válidos quando a escrita foi concluída.
				}
			}
			available = true;
		} catch (IOException | RuntimeException exception) {
			log.warn("Volume de imagens indisponível: tipo={}", exception.getClass().getName());
		} finally {
			if (sentinel != null) {
				try {
					Files.deleteIfExists(sentinel);
				} catch (IOException | RuntimeException exception) {
					available = false;
					log.warn("Sentinela do volume de imagens não foi removida: tipo={}",
							exception.getClass().getName());
				}
			}
		}
		return available ? Health.up().build() : Health.down().build();
	}
}
