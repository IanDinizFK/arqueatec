package br.com.arqueatec.backend.domain.contato;

import org.junit.jupiter.api.Test;
import java.time.Instant;
import java.util.List;
import static org.assertj.core.api.Assertions.assertThat;

class EmailOutboxTest {
	private static final Instant AGORA=Instant.parse("2026-09-10T12:00:00Z");
	@Test void deveAplicarBackoffEAtingirFalhaNaTerceiraTentativa(){
		EmailOutbox outbox=contato().getOutbox();
		outbox.falha(AGORA,"SMTP_FAILURE"); assertThat(outbox.getStatus()).isEqualTo(StatusEmail.PENDENTE); assertThat(outbox.getProximaTentativa()).isEqualTo(AGORA.plusSeconds(300));
		outbox.falha(AGORA,"SMTP_FAILURE"); assertThat(outbox.getProximaTentativa()).isEqualTo(AGORA.plusSeconds(1800));
		outbox.falha(AGORA,"SMTP_FAILURE"); assertThat(outbox.getStatus()).isEqualTo(StatusEmail.FALHA); assertThat(outbox.getTentativas()).isEqualTo(3);
	}
	@Test void devePermitirReprocessarSomenteFalha(){EmailOutbox outbox=contato().getOutbox();outbox.falha(AGORA,"X");outbox.falha(AGORA,"X");outbox.falha(AGORA,"X");outbox.reprocessar(AGORA);assertThat(outbox.getStatus()).isEqualTo(StatusEmail.PENDENTE);assertThat(outbox.getTentativas()).isZero();}
	private static SolicitacaoContato contato(){return SolicitacaoContato.criar("a".repeat(64),"b".repeat(64),"Ana","Silva",null,"ana@example.com","83999999999",PerfilContato.PRODUTOR,MotivoContato.COMPRA,"Olá",List.of("NoFire"),"v1","Contato",AGORA,AGORA.plusSeconds(86400),null);}
}
