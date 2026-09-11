package br.com.arqueatec.backend.security; import br.com.arqueatec.backend.exception.ContatoRejeitadoException; import org.springframework.stereotype.Component;
@Component public class HoneypotValidator { public void validar(String website){if(website!=null&&!website.isBlank())throw new ContatoRejeitadoException();} }
