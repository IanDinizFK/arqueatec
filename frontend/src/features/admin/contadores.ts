import { createContext, useContext } from "react";

/**
 * Canal pelo qual páginas do painel informam ao menu a quantidade de contatos novos
 * (status `RECEBIDA`). A spec 028 alimenta este valor; sem provedor, a chamada é ignorada.
 */
export const DefinirContatosNovosContext = createContext<(quantidade: number | undefined) => void>(
  () => undefined,
);

export function useDefinirContatosNovos(): (quantidade: number | undefined) => void {
  return useContext(DefinirContatosNovosContext);
}

/** Texto anunciado para o item Contatos, com a contagem quando houver (ex.: "Contatos, 3 novos"). */
export function rotuloContatos(quantidade: number | undefined): string {
  if (!quantidade || quantidade < 1) return "Contatos";
  return `Contatos, ${quantidade} ${quantidade === 1 ? "novo" : "novos"}`;
}
