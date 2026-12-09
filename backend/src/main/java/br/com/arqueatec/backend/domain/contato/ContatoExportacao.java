package br.com.arqueatec.backend.domain.contato;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;

/** Registro imutável de uma exportação CSV; guarda somente filtros (enums/datas), nunca dados dos solicitantes. */
@Entity
@Table(name = "tb_contato_exportacoes")
public class ContatoExportacao {
	@Id @GeneratedValue(strategy = GenerationType.IDENTITY)
	@Column(name = "id_exportacao") private Long id;
	@Column(name = "ek_public_id", nullable = false, updatable = false) private UUID publicId;
	@Column(name = "fk_usuario_id", nullable = false, updatable = false) private Long usuarioId;
	@Column(name = "dt_exportacao", nullable = false, updatable = false) private Instant exportadoEm;
	@JdbcTypeCode(SqlTypes.JSON)
	@Column(name = "ds_filtros", nullable = false, updatable = false) private Map<String, String> filtros;
	@Column(name = "nu_linhas", nullable = false, updatable = false) private int linhas;
	@Column(name = "created_at", nullable = false, updatable = false) private Instant criadoEm;

	protected ContatoExportacao() { }

	public static ContatoExportacao registrar(Long usuarioId, Map<String, String> filtros, int linhas, Instant agora) {
		if (linhas < 0) throw new IllegalArgumentException("linhas inválidas");
		var exportacao = new ContatoExportacao();
		exportacao.publicId = UUID.randomUUID();
		exportacao.usuarioId = Objects.requireNonNull(usuarioId);
		exportacao.exportadoEm = Objects.requireNonNull(agora);
		exportacao.filtros = new LinkedHashMap<>(Objects.requireNonNull(filtros));
		exportacao.linhas = linhas;
		exportacao.criadoEm = agora;
		return exportacao;
	}

	public Long getId() { return id; }
	public UUID getPublicId() { return publicId; }
	public Long getUsuarioId() { return usuarioId; }
	public Instant getExportadoEm() { return exportadoEm; }
	public Map<String, String> getFiltros() { return Map.copyOf(filtros); }
	public int getLinhas() { return linhas; }
}
