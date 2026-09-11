package br.com.arqueatec.backend.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;
import java.time.Duration;

@Validated
@ConfigurationProperties(prefix = "arqueatec.contact")
public record ContatoProperties(int retentionDays, Integer consentRetentionDays, int maxAttempts,
        Duration rateLimitWindow, int outboxBatchSize, int retentionBatchSize, String outboxCron,
        String retentionCron, boolean mailEnabled, String mailFrom, String mailTo, String privacyEmail) {
    public ContatoProperties {
        if (retentionDays != 180 || maxAttempts != 5 || rateLimitWindow == null || rateLimitWindow.isNegative()
                || outboxBatchSize < 1 || outboxBatchSize > 100 || retentionBatchSize < 1 || retentionBatchSize > 500)
            throw new IllegalArgumentException("Configuração de contato inválida");
        if (!"noreply@arqueatec.com.br".equals(mailFrom)) throw new IllegalArgumentException("Remetente inválido");
        if (mailEnabled && (mailTo == null || mailTo.isBlank())) throw new IllegalArgumentException("Destinatário obrigatório");
        if (consentRetentionDays != null && consentRetentionDays < retentionDays)
            throw new IllegalArgumentException("Retenção do consentimento inválida");
    }
}
