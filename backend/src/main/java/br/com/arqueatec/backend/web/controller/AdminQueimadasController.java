package br.com.arqueatec.backend.web.controller;

import br.com.arqueatec.backend.service.queimadas.ColetaInpeService;
import br.com.arqueatec.backend.service.queimadas.ResultadoColetaQueimada;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.Objects;

/**
 * Operações administrativas de controle e disparo de ingestão de queimadas.
 * Protegido estritamente por perfil ADMIN.
 */
@RestController
@RequestMapping(value = "/api/v1/admin/queimadas", produces = MediaType.APPLICATION_JSON_VALUE)
@SecurityRequirement(name = "bearerAuth")
@Tag(name = "Queimadas administrativas", description = "Operações administrativas de ingestão e controle de focos")
public class AdminQueimadasController {

	private final ColetaInpeService coletaInpeService;

	public AdminQueimadasController(ColetaInpeService coletaInpeService) {
		this.coletaInpeService = Objects.requireNonNull(coletaInpeService, "coletaInpeService");
	}

	@PostMapping("/coletas")
	@PreAuthorize("hasRole('ADMIN')")
	@Operation(summary = "Dispara a coleta de focos do INPE",
			description = "Executa a coleta do INPE para a data informada (ou D-1 por padrão), com idempotência garantida por hash SHA-256.")
	public ResponseEntity<ResultadoColetaQueimada> dispararColeta(
			@Parameter(description = "Data de competência no formato AAAA-MM-DD (opcional; padrão D-1)")
			@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate data) {
		ResultadoColetaQueimada resultado = (data != null)
				? coletaInpeService.executarColeta(data)
				: coletaInpeService.executarColetaDiaria();
		return ResponseEntity.ok(resultado);
	}
}
