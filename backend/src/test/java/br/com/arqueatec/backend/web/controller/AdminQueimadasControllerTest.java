package br.com.arqueatec.backend.web.controller;

import br.com.arqueatec.backend.service.queimadas.ColetaInpeService;
import br.com.arqueatec.backend.service.queimadas.ResultadoColetaQueimada;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.ResponseEntity;

import java.time.LocalDate;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AdminQueimadasControllerTest {

	@Mock
	private ColetaInpeService coletaInpeService;

	@InjectMocks
	private AdminQueimadasController controller;

	@Test
	void deveDispararColetaDiariaQuandoDataNaoInformada() {
		when(coletaInpeService.executarColetaDiaria())
				.thenReturn(ResultadoColetaQueimada.sucesso(1L, "INPE", LocalDate.of(2026, 9, 10), 10, 10, 0));

		ResponseEntity<ResultadoColetaQueimada> response = controller.dispararColeta(null);

		assertThat(response.getStatusCode().is2xxSuccessful()).isTrue();
		assertThat(response.getBody()).isNotNull();
		assertThat(response.getBody().publicado()).isTrue();
		verify(coletaInpeService).executarColetaDiaria();
	}

	@Test
	void deveDispararColetaEspecificaQuandoDataInformada() {
		LocalDate data = LocalDate.of(2026, 9, 5);
		when(coletaInpeService.executarColeta(data))
				.thenReturn(ResultadoColetaQueimada.sucesso(2L, "INPE", data, 50, 50, 0));

		ResponseEntity<ResultadoColetaQueimada> response = controller.dispararColeta(data);

		assertThat(response.getStatusCode().is2xxSuccessful()).isTrue();
		assertThat(response.getBody()).isNotNull();
		assertThat(response.getBody().aceitos()).isEqualTo(50);
		verify(coletaInpeService).executarColeta(data);
	}
}
