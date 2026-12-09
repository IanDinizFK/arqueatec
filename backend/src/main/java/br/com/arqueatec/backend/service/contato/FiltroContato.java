package br.com.arqueatec.backend.service.contato;

import br.com.arqueatec.backend.domain.contato.MotivoContato;
import br.com.arqueatec.backend.domain.contato.PerfilContato;
import br.com.arqueatec.backend.domain.contato.StatusAtendimento;
import br.com.arqueatec.backend.domain.contato.StatusEmail;
import br.com.arqueatec.backend.exception.ContatoRejeitadoException;

import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** Filtros administrativos de contatos; {@code fim} é exclusivo. Contém apenas enums e datas. */
public record FiltroContato(StatusAtendimento status, StatusEmail emailStatus, MotivoContato motivo,
		PerfilContato perfil, Instant inicio, Instant fim) {

	public FiltroContato {
		if (inicio != null && fim != null && inicio.isAfter(fim)) throw new ContatoRejeitadoException();
	}

	/** Mesmo filtro com outro limite superior (exclusivo); usado para fixar a janela da exportação. */
	public FiltroContato comFim(Instant novoFim) {
		return new FiltroContato(status, emailStatus, motivo, perfil, inicio, novoFim);
	}

	/** Nomes (snake_case seguro) dos filtros informados, para auditoria sem valores. */
	public List<String> nomesInformados() {
		List<String> nomes = new ArrayList<>();
		if (status != null) nomes.add("status");
		if (emailStatus != null) nomes.add("email_status");
		if (motivo != null) nomes.add("motivo");
		if (perfil != null) nomes.add("perfil");
		if (inicio != null) nomes.add("inicio");
		if (fim != null) nomes.add("fim");
		return nomes;
	}

	/** Valores (enum/ISO-8601) dos filtros informados, para a coluna JSONB da exportação. */
	public Map<String, String> valoresInformados() {
		Map<String, String> valores = new LinkedHashMap<>();
		if (status != null) valores.put("status", status.name());
		if (emailStatus != null) valores.put("email_status", emailStatus.name());
		if (motivo != null) valores.put("motivo", motivo.name());
		if (perfil != null) valores.put("perfil", perfil.name());
		if (inicio != null) valores.put("inicio", inicio.toString());
		if (fim != null) valores.put("fim", fim.toString());
		return valores;
	}
}
