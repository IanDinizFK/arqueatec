package br.com.arqueatec.backend.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.util.unit.DataSize;
import org.springframework.validation.annotation.Validated;

import java.nio.file.Path;
import java.util.Objects;

/** Limites invariáveis e raiz externa usada exclusivamente pelo adapter de imagens. */
@Validated
@ConfigurationProperties(prefix = "arqueatec.image-storage")
public record ImageStorageProperties(Path root, DataSize maxFileSize, int maxWidth, int maxHeight) {
	private static final DataSize FIVE_MEBIBYTES = DataSize.ofBytes(5L * 1024 * 1024);

	public ImageStorageProperties {
		Objects.requireNonNull(root, "root");
		Objects.requireNonNull(maxFileSize, "maxFileSize");
		if (!root.isAbsolute()) throw new IllegalArgumentException("root deve ser um caminho absoluto");
		root = root.normalize();
		if (!FIVE_MEBIBYTES.equals(maxFileSize)) throw new IllegalArgumentException("max-file-size deve ser 5MB");
		if (maxWidth != 4096 || maxHeight != 4096) {
			throw new IllegalArgumentException("dimensões máximas devem ser 4096x4096");
		}
	}
}
