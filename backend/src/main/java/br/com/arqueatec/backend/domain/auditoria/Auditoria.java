package br.com.arqueatec.backend.domain.auditoria;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.Objects;
import java.util.UUID;

/** Registro imutável de metadados de uma mutação administrativa. */
@Entity
@Table(name = "tb_auditorias")
public class Auditoria {
	@Id @GeneratedValue(strategy = GenerationType.IDENTITY)
	@Column(name = "id_auditoria") private Long id;
	@Column(name = "fk_usuario_id") private Long usuarioId;
	@Column(name = "ds_recurso", nullable = false, length = 80) private String recurso;
	@Column(name = "id_recurso", nullable = false) private Long recursoId;
	@Enumerated(EnumType.STRING) @Column(name = "ds_acao", nullable = false, length = 40) private AcaoAuditoria acao;
	@Enumerated(EnumType.STRING) @Column(name = "ds_resultado", nullable = false, length = 30) private ResultadoAuditoria resultado;
	@Column(name = "ds_campos_alterados", length = 1000) private String camposAlterados;
	@Column(name = "ek_correlation_id", nullable = false) private UUID correlationId;
	@Column(name = "dt_evento", nullable = false, updatable = false) private Instant eventoEm;
	@Column(name = "dt_retencao_ate", nullable = false) private Instant retencaoAte;
	@Column(name = "created_at", nullable = false, updatable = false) private Instant criadoEm;
	@Column(name = "updated_at", nullable = false) private Instant atualizadoEm;
	@Column(name = "created_by") private Long criadoPor;
	@Column(name = "updated_by") private Long atualizadoPor;

	protected Auditoria() { }

	private Auditoria(Long usuarioId, String recurso, Long recursoId, AcaoAuditoria acao,
			ResultadoAuditoria resultado, String camposAlterados, UUID correlationId,
			Instant eventoEm, Instant retencaoAte) {
		this.usuarioId = usuarioId;
		this.recurso = Objects.requireNonNull(recurso);
		this.recursoId = Objects.requireNonNull(recursoId);
		this.acao = Objects.requireNonNull(acao);
		this.resultado = Objects.requireNonNull(resultado);
		this.camposAlterados = camposAlterados;
		this.correlationId = Objects.requireNonNull(correlationId);
		this.eventoEm = Objects.requireNonNull(eventoEm);
		this.retencaoAte = Objects.requireNonNull(retencaoAte);
		this.criadoPor = usuarioId;
		this.atualizadoPor = usuarioId;
	}

	public static Auditoria registrar(Long usuarioId, String recurso, Long recursoId, AcaoAuditoria acao,
			ResultadoAuditoria resultado, String camposAlterados, UUID correlationId,
			Instant eventoEm, Instant retencaoAte) {
		return new Auditoria(usuarioId, recurso, recursoId, acao, resultado, camposAlterados,
				correlationId, eventoEm, retencaoAte);
	}

	@PrePersist void aoPersistir() {
		Instant agora = Instant.now();
		if (criadoEm == null) criadoEm = agora;
		atualizadoEm = agora;
	}

	public Long getId() { return id; }
	public Long getUsuarioId() { return usuarioId; }
	public String getRecurso() { return recurso; }
	public Long getRecursoId() { return recursoId; }
	public AcaoAuditoria getAcao() { return acao; }
	public ResultadoAuditoria getResultado() { return resultado; }
	public String getCamposAlterados() { return camposAlterados; }
	public UUID getCorrelationId() { return correlationId; }
	public Instant getEventoEm() { return eventoEm; }
	public Instant getRetencaoAte() { return retencaoAte; }
}
