import { useEffect } from "react";

const CONTEUDO_NOINDEX = "noindex,nofollow";

/**
 * Impede a indexação de qualquer página do painel (AC-025-010) sem depender de `robots.txt`,
 * que revelaria o caminho. Reutiliza a meta `robots` do `index.html` e restaura o valor anterior
 * (ou remove a meta, se foi criada aqui) ao desmontar.
 */
export function useNoIndex(): void {
  useEffect(() => {
    const existente = document.head.querySelector<HTMLMetaElement>('meta[name="robots"]');
    if (existente) {
      const anterior = existente.getAttribute("content");
      existente.setAttribute("content", CONTEUDO_NOINDEX);
      return () => {
        if (anterior === null) {
          existente.removeAttribute("content");
        } else {
          existente.setAttribute("content", anterior);
        }
      };
    }

    const criada = document.createElement("meta");
    criada.name = "robots";
    criada.content = CONTEUDO_NOINDEX;
    document.head.appendChild(criada);
    return () => {
      criada.remove();
    };
  }, []);
}
