package br.com.arqueatec.backend.service.queimadas;

import br.com.arqueatec.backend.domain.queimadas.StatusLoteQueimada;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.util.Objects;

/**
 * Executor administrativo de carga histórica de queimadas por intervalo.
 * Execução desacoplada do job diário, com idempotência garantida por competência e hash.
 */
@Component
@ConditionalOnProperty(name = "arqueatec.queimadas.carga-historica.enabled", havingValue = "true", matchIfMissing = false)
public class CargaHistoricaQueimadasRunner implements CommandLineRunner {
	private static final Logger log = LoggerFactory.getLogger(CargaHistoricaQueimadasRunner.class);

	private final ColetaInpeService coletaInpeService;

	@org.springframework.beans.factory.annotation.Value("${arqueatec.queimadas.carga-historica.data-inicio:#{null}}")
	private String dataInicioProp;

	@org.springframework.beans.factory.annotation.Value("${arqueatec.queimadas.carga-historica.data-fim:#{null}}")
	private String dataFimProp;

	public CargaHistoricaQueimadasRunner(ColetaInpeService coletaInpeService) {
		this.coletaInpeService = Objects.requireNonNull(coletaInpeService, "coletaInpeService");
	}

	public record ResultadoCargaHistorica(
			int diasProcessados,
			int diasComSucesso,
			int diasFalha,
			int diasIgnorados,
			long totalFocosAceitos
	) {
	}

	@Override
	public void run(String... args) {
		log.info("Carga histórica habilitada via configuração.");
		if (dataInicioProp != null && !dataInicioProp.isBlank() && dataFimProp != null && !dataFimProp.isBlank()) {
			LocalDate inicio = LocalDate.parse(dataInicioProp.trim());
			LocalDate fim = LocalDate.parse(dataFimProp.trim());
			log.info("Disparando carga histórica automática de {} até {}...", inicio, fim);
			executarCargaIntervalo(inicio, fim);
		} else {
			log.info("Aguardando comando administrativo explícito ou propriedades data-inicio e data-fim.");
		}
	}

	/**
	 * Executa a carga histórica dia a dia para o intervalo informado de forma idempotente.
	 */
	public ResultadoCargaHistorica executarCargaIntervalo(LocalDate inicio, LocalDate fim) {
		Objects.requireNonNull(inicio, "inicio");
		Objects.requireNonNull(fim, "fim");

		if (fim.isBefore(inicio)) {
			throw new IllegalArgumentException("Data final não pode ser anterior à data inicial");
		}

		log.info("Iniciando carga histórica de queimadas no intervalo [{} até {}]...", inicio, fim);

		int diasProcessados = 0;
		int diasComSucesso = 0;
		int diasFalha = 0;
		int diasIgnorados = 0;
		long totalFocosAceitos = 0;

		LocalDate atual = inicio;
		while (!atual.isAfter(fim)) {
			diasProcessados++;
			try {
				ResultadoColetaQueimada resultado = coletaInpeService.executarColeta(atual);
				if (resultado.publicado()) {
					diasComSucesso++;
					totalFocosAceitos += resultado.aceitos();
				} else if (resultado.status() == StatusLoteQueimada.PUBLICADO) {
					// Ignorado idempotente (já publicado previamente)
					diasIgnorados++;
				} else {
					diasFalha++;
				}
			} catch (Exception e) {
				diasFalha++;
				log.warn("Falha não-bloqueante na carga histórica para o dia {}: {}", atual, e.getMessage());
			}

			atual = atual.plusDays(1);
		}

		log.info("Carga histórica concluída: diasProcessados={}, sucesso={}, ignorados={}, falha={}, focosAceitos={}",
				diasProcessados, diasComSucesso, diasIgnorados, diasFalha, totalFocosAceitos);

		return new ResultadoCargaHistorica(diasProcessados, diasComSucesso, diasFalha, diasIgnorados, totalFocosAceitos);
	}
}
