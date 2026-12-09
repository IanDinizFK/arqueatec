import { createContext, useContext } from "react";

export interface ContextoFiguras {
  /** URL de exibição por `imagemPublicId` (vindas da notícia ou de uploads desta sessão). */
  readonly urls: Readonly<Record<string, string>>;
  /** Mensagens de erro do servidor por caminho (`conteudo.content[i].attrs.alt`). */
  readonly erros: Readonly<Record<string, string>>;
  /** Exige alt preenchido (modo publicar) para destacar pendências. */
  readonly exigirAlt: boolean;
}

export const FigurasContext = createContext<ContextoFiguras>({ urls: {}, erros: {}, exigirAlt: false });

export function useFiguras(): ContextoFiguras {
  return useContext(FigurasContext);
}
