package br.com.arqueatec.backend.web.dto.contato;

import br.com.arqueatec.backend.domain.contato.*;
import jakarta.validation.Validation;
import org.junit.jupiter.api.Test;
import java.util.List;
import static org.assertj.core.api.Assertions.assertThat;

class CriarContatoRequestTest {
	@Test void deveExigirConsentimento(){try(var validator=Validation.buildDefaultValidatorFactory()){var request=new CriarContatoRequest("Ana","Silva",null,"ana@example.com","83999999999",PerfilContato.PRODUTOR,MotivoContato.COMPRA,List.of(),null,false,"v1",null);assertThat(validator.getValidator().validate(request)).extracting(v->v.getPropertyPath().toString()).contains("consentimento");}}
	@Test void deveAceitarPayloadValido(){try(var validator=Validation.buildDefaultValidatorFactory()){var request=new CriarContatoRequest("Ana","Silva",null,"ana@example.com","83999999999",PerfilContato.PRODUTOR,MotivoContato.COMPRA,List.of("NoFire"),"Mensagem",true,"v1",null);assertThat(validator.getValidator().validate(request)).isEmpty();}}
}
