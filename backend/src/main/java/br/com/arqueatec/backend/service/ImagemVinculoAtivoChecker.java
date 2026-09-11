package br.com.arqueatec.backend.service;

/**
 * Porta para verificar se uma imagem está vinculada a conteúdo ativo.
 *
 * <p>Implementações de domínios que referenciarem imagens podem consultar suas próprias tabelas
 * sem introduzir dependência da entidade {@code Imagem} ou de seus repositórios neste contrato.</p>
 */
@FunctionalInterface
public interface ImagemVinculoAtivoChecker {

	/**
	 * Informa se há pelo menos um vínculo ativo para a imagem persistida.
	 *
	 * @param imagemId identificador interno da imagem; nunca deve ser um identificador fornecido
	 *                 diretamente pelo cliente
	 * @return {@code true} quando a remoção da imagem deve ser impedida
	 */
	boolean possuiVinculoAtivo(Long imagemId);
}
