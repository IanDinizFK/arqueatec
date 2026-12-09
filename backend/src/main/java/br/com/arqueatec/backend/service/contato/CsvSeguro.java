package br.com.arqueatec.backend.service.contato;

/** Neutraliza injeção de fórmulas em células CSV (OWASP CSV Injection) preservando o dado. */
public final class CsvSeguro {
	private static final char PREFIXO = '\'';

	private CsvSeguro() { }

	/** Nulo vira vazio; células iniciadas por {@code = + - @ TAB CR} recebem o prefixo apóstrofo. */
	public static String neutralizar(String valor) {
		if (valor == null || valor.isEmpty()) return "";
		return perigosa(valor.charAt(0)) ? PREFIXO + valor : valor;
	}

	private static boolean perigosa(char inicial) {
		return inicial == '=' || inicial == '+' || inicial == '-' || inicial == '@' || inicial == '\t' || inicial == '\r';
	}
}
