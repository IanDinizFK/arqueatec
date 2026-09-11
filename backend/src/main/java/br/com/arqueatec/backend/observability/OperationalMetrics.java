package br.com.arqueatec.backend.observability;

import br.com.arqueatec.backend.config.ImageStorageProperties;
import io.micrometer.core.instrument.Counter;
import io.micrometer.core.instrument.Gauge;
import io.micrometer.core.instrument.MeterRegistry;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Objects;

/** Fachada de métricas com nomes e tags fechados, sem entrada livre. */
@Component
public class OperationalMetrics {
	public static final double IMAGE_STORAGE_USAGE_ALERT_THRESHOLD = 0.80d;

	private final Counter authSuccess;
	private final Counter authFailure;
	private final Counter authBlocked;
	private final Counter auditFailure;
	private final Counter retentionSuccess;
	private final Counter retentionFailure;
	private final Counter imageUploadsAccepted;
	private final Counter imageUploadsRejected;
	private final Counter imageBytesAccepted;
	private final Counter imageFileMissing;
	private final Counter contactCreated;
	private final Counter contactReplay;
	private final Counter contactRateLimited;
	private final Counter contactEmailSent;
	private final Counter contactEmailRetry;
	private final Counter contactEmailFailed;
	private final Counter contactAnonymized;
	private final Path imageRoot;

	public OperationalMetrics(MeterRegistry registry, ImageStorageProperties imageStorageProperties) {
		authSuccess = registry.counter("arqueatec.auth.attempts", "result", "success");
		authFailure = registry.counter("arqueatec.auth.attempts", "result", "failure");
		authBlocked = registry.counter("arqueatec.auth.attempts", "result", "blocked");
		auditFailure = registry.counter("arqueatec.audit.failure");
		retentionSuccess = registry.counter("arqueatec.audit.retention", "result", "success");
		retentionFailure = registry.counter("arqueatec.audit.retention", "result", "failure");
		imageUploadsAccepted = registry.counter("arqueatec.image.uploads", "result", "accepted");
		imageUploadsRejected = registry.counter("arqueatec.image.uploads", "result", "rejected");
		imageBytesAccepted = registry.counter("arqueatec.image.bytes");
		imageFileMissing = registry.counter("arqueatec.image.file_missing");
		contactCreated = registry.counter("arqueatec.contact.requests", "result", "created");
		contactReplay = registry.counter("arqueatec.contact.requests", "result", "replay");
		contactRateLimited = registry.counter("arqueatec.contact.requests", "result", "rate_limited");
		contactEmailSent = registry.counter("arqueatec.contact.email", "result", "sent");
		contactEmailRetry = registry.counter("arqueatec.contact.email", "result", "retry");
		contactEmailFailed = registry.counter("arqueatec.contact.email", "result", "failed");
		contactAnonymized = registry.counter("arqueatec.contact.retention", "result", "anonymized");
		imageRoot = Objects.requireNonNull(imageStorageProperties, "imageStorageProperties")
				.root().toAbsolutePath().normalize();
		Gauge.builder("arqueatec.image.storage.usage_ratio", this, OperationalMetrics::storageUsageRatio)
				.description("Proporção utilizada do volume de imagens")
				.register(registry);
		Gauge.builder("arqueatec.image.storage.usage_threshold_ratio",
					() -> IMAGE_STORAGE_USAGE_ALERT_THRESHOLD)
				.description("Limite de alerta de uso do volume de imagens")
				.register(registry);
	}

	public void authSuccess() { authSuccess.increment(); }
	public void authFailure() { authFailure.increment(); }
	public void authBlocked() { authBlocked.increment(); }
	public void auditFailure() { auditFailure.increment(); }
	public void retentionSuccess() { retentionSuccess.increment(); }
	public void retentionFailure() { retentionFailure.increment(); }

	public void imageUploadAccepted(long bytes) {
		imageUploadsAccepted.increment();
		if (bytes > 0) {
			imageBytesAccepted.increment(bytes);
		}
	}

	public void imageUploadRejected() { imageUploadsRejected.increment(); }
	public void imageFileMissing() { imageFileMissing.increment(); }
	public void contactCreated() { contactCreated.increment(); }
	public void contactReplay() { contactReplay.increment(); }
	public void contactRateLimited() { contactRateLimited.increment(); }
	public void contactEmailSent() { contactEmailSent.increment(); }
	public void contactEmailRetry() { contactEmailRetry.increment(); }
	public void contactEmailFailed() { contactEmailFailed.increment(); }
	public void contactAnonymized() { contactAnonymized.increment(); }

	private double storageUsageRatio() {
		try {
			var fileStore = Files.getFileStore(imageRoot);
			long total = fileStore.getTotalSpace();
			long usable = fileStore.getUsableSpace();
			if (total <= 0) {
				return 1.0d;
			}
			long used = Math.max(0L, total - Math.min(total, usable));
			return Math.min(1.0d, (double) used / total);
		} catch (IOException | RuntimeException exception) {
			return 1.0d;
		}
	}
}
