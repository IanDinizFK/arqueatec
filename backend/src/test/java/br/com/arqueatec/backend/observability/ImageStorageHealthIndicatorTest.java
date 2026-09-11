package br.com.arqueatec.backend.observability;

import br.com.arqueatec.backend.config.ImageStorageProperties;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.boot.health.contributor.Status;
import org.springframework.util.unit.DataSize;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;

import static org.assertj.core.api.Assertions.assertThat;

class ImageStorageHealthIndicatorTest {

	@Test
	void deveTestarEscritaEDeletarSentinelaSemDetalhes(@TempDir Path root) throws IOException {
		ImageStorageHealthIndicator indicator = new ImageStorageHealthIndicator(properties(root));

		var health = indicator.health();

		assertThat(health.getStatus()).isEqualTo(Status.UP);
		assertThat(health.getDetails()).isEmpty();
		try (var arquivos = Files.list(root)) {
			assertThat(arquivos).isEmpty();
		}
	}

	@Test
	void deveIndicarDownQuandoRaizNaoForDiretorio(@TempDir Path root) throws IOException {
		Path arquivo = root.resolve("nao-e-diretorio");
		Files.createFile(arquivo);
		ImageStorageHealthIndicator indicator = new ImageStorageHealthIndicator(properties(arquivo));

		var health = indicator.health();

		assertThat(health.getStatus()).isEqualTo(Status.DOWN);
		assertThat(health.getDetails()).isEmpty();
	}

	private static ImageStorageProperties properties(Path root) {
		return new ImageStorageProperties(root.toAbsolutePath(), DataSize.ofMegabytes(5), 4096, 4096);
	}
}
