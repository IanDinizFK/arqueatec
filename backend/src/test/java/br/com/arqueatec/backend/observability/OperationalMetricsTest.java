package br.com.arqueatec.backend.observability;

import br.com.arqueatec.backend.config.ImageStorageProperties;
import io.micrometer.core.instrument.simple.SimpleMeterRegistry;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.util.unit.DataSize;

import java.nio.file.Path;

import static org.assertj.core.api.Assertions.assertThat;

class OperationalMetricsTest {

	@Test
	void deveRegistrarMetricasDeImagemComTagsFechadas(@TempDir Path root) {
		SimpleMeterRegistry registry = new SimpleMeterRegistry();
		OperationalMetrics metrics = new OperationalMetrics(registry,
				new ImageStorageProperties(root.toAbsolutePath(), DataSize.ofMegabytes(5), 4096, 4096));

		metrics.imageUploadAccepted(1234);
		metrics.imageUploadRejected();
		metrics.imageFileMissing();

		assertThat(registry.get("arqueatec.image.uploads").tag("result", "accepted").counter().count())
				.isEqualTo(1);
		assertThat(registry.get("arqueatec.image.uploads").tag("result", "rejected").counter().count())
				.isEqualTo(1);
		assertThat(registry.get("arqueatec.image.bytes").counter().count()).isEqualTo(1234);
		assertThat(registry.get("arqueatec.image.file_missing").counter().count()).isEqualTo(1);
		assertThat(registry.get("arqueatec.image.storage.usage_ratio").gauge().value())
				.isBetween(0.0, 1.0);
		assertThat(registry.get("arqueatec.image.storage.usage_threshold_ratio").gauge().value())
				.isEqualTo(OperationalMetrics.IMAGE_STORAGE_USAGE_ALERT_THRESHOLD);
		assertThat(registry.get("arqueatec.image.bytes").counter().getId().getTags()).isEmpty();
		assertThat(registry.get("arqueatec.image.storage.usage_ratio").gauge().getId().getTags()).isEmpty();
	}

	@Test
	void deveRegistrarMetricasDeExportacaoDeContatosComTagResultado(@TempDir Path root) {
		SimpleMeterRegistry registry = new SimpleMeterRegistry();
		OperationalMetrics metrics = new OperationalMetrics(registry,
				new ImageStorageProperties(root.toAbsolutePath(), DataSize.ofMegabytes(5), 4096, 4096));

		metrics.contactExportSuccess(120);
		metrics.contactExportLimit();
		metrics.contactExportError();

		assertThat(registry.get("arqueatec.contact.export").tag("result", "success").counter().count()).isEqualTo(1);
		assertThat(registry.get("arqueatec.contact.export").tag("result", "limit").counter().count()).isEqualTo(1);
		assertThat(registry.get("arqueatec.contact.export").tag("result", "error").counter().count()).isEqualTo(1);
		assertThat(registry.get("arqueatec.contact.export.rows").summary().totalAmount()).isEqualTo(120);
	}
}
