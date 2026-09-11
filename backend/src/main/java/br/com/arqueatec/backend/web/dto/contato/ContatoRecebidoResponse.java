package br.com.arqueatec.backend.web.dto.contato; import br.com.arqueatec.backend.domain.contato.StatusAtendimento; import java.time.Instant; import java.util.UUID;
public record ContatoRecebidoResponse(UUID protocolo,StatusAtendimento status,Instant recebidoEm,String prazoResposta) {}
