package br.com.arqueatec.backend.config;

import org.junit.jupiter.api.Test;
import org.springframework.util.unit.DataSize;

import java.nio.file.Path;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatIllegalArgumentException;

class ImageStoragePropertiesTest {

	@Test
	void deveAceitarRaizAbsolutaELimitesDaSpec() {
		Path root = Path.of(System.getProperty("java.io.tmpdir"), "arqueatec-images").toAbsolutePath();

		ImageStorageProperties properties = new ImageStorageProperties(root, DataSize.ofMegabytes(5), 4096, 4096);

		assertThat(properties.root()).isAbsolute().isEqualTo(root.normalize());
	}

	@Test
	void deveRejeitarRaizRelativaOuLimitesDiferentes() {
		assertThatIllegalArgumentException().isThrownBy(() ->
				new ImageStorageProperties(Path.of("imagens"), DataSize.ofMegabytes(5), 4096, 4096));
		assertThatIllegalArgumentException().isThrownBy(() ->
				new ImageStorageProperties(Path.of(System.getProperty("java.io.tmpdir")).toAbsolutePath(),
						DataSize.ofMegabytes(6), 4096, 4096));
	}
}
