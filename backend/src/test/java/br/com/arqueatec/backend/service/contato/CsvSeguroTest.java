package br.com.arqueatec.backend.service.contato;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import static org.assertj.core.api.Assertions.assertThat;

class CsvSeguroTest {

	@ParameterizedTest
	@ValueSource(strings = {"=SOMA(A1:A2)", "+5583999990000", "-10", "@usuario", "\tcmd", "\rcmd"})
	void devePrefixarApostrofoEmCelulasQuePodemSerInterpretadasComoFormula(String entrada) {
		assertThat(CsvSeguro.neutralizar(entrada)).isEqualTo("'" + entrada);
	}

	@ParameterizedTest
	@ValueSource(strings = {"Maria", "(83) 99999-0000", "a=b", "texto-com-hifen", "x@y.com", "1+1", "'ja-prefixado"})
	void deveManterValoresNormaisIntactos(String entrada) {
		assertThat(CsvSeguro.neutralizar(entrada)).isEqualTo(entrada);
	}

	@Test
	void deveConverterNuloEVazioEmTextoVazio() {
		assertThat(CsvSeguro.neutralizar(null)).isEmpty();
		assertThat(CsvSeguro.neutralizar("")).isEmpty();
	}

	@Test
	void naoDeveAvaliarCaracteresPerigososNoMeioDoTexto() {
		assertThat(CsvSeguro.neutralizar("ola =cmd")).isEqualTo("ola =cmd");
	}
}
