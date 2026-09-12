package br.com.arqueatec.backend.service.queimadas;

import br.com.arqueatec.backend.domain.queimadas.StatusLoteQueimada;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class CargaHistoricaQueimadasRunnerTest {

	@Mock
	private ColetaInpeService coletaInpeService;

	private CargaHistoricaQueimadasRunner runner;

	@BeforeEach
	void setUp() {
		runner = new CargaHistoricaQueimadasRunner(coletaInpeService);
	}

	@Test
	void deveExecutarCargaEmIntervaloContandoSucessosEIdempotencias() {
		LocalDate d1 = LocalDate.of(2026, 8, 1);
		LocalDate d2 = LocalDate.of(2026, 8, 2);
		LocalDate d3 = LocalDate.of(2026, 8, 3);

		// d1: sucesso publicado com 10 focos
		when(coletaInpeService.executarColeta(d1))
				.thenReturn(ResultadoColetaQueimada.sucesso(1L, "INPE", d1, 10, 10, 0));

		// d2: já publicado (ignorado idempotente)
		when(coletaInpeService.executarColeta(d2))
				.thenReturn(ResultadoColetaQueimada.ignoradoIdempotente(2L, "INPE", d2));

		// d3: rejeitado
		when(coletaInpeService.executarColeta(d3))
				.thenReturn(ResultadoColetaQueimada.rejeitado(3L, "INPE", d3, 0, 0, "TIMEOUT", "Timeout"));

		CargaHistoricaQueimadasRunner.ResultadoCargaHistorica resultado = runner.executarCargaIntervalo(d1, d3);

		assertThat(resultado.diasProcessados()).isEqualTo(3);
		assertThat(resultado.diasComSucesso()).isEqualTo(1);
		assertThat(resultado.diasIgnorados()).isEqualTo(1);
		assertThat(resultado.diasFalha()).isEqualTo(1);
		assertThat(resultado.totalFocosAceitos()).isEqualTo(10);

		verify(coletaInpeService, times(3)).executarColeta(org.mockito.ArgumentMatchers.any());
	}

	@Test
	void deveRejeitarIntervaloInvalido() {
		LocalDate d1 = LocalDate.of(2026, 8, 5);
		LocalDate d2 = LocalDate.of(2026, 8, 1);

		assertThatThrownBy(() -> runner.executarCargaIntervalo(d1, d2))
				.isInstanceOf(IllegalArgumentException.class);
	}
}
