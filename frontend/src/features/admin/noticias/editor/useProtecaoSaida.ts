import { useEffect } from "react";
import { useBlocker } from "react-router-dom";

/**
 * Protege alterações não salvas (AC-027-013): bloqueia a navegação interna da SPA enquanto
 * houver alterações e pede confirmação ao fechar/recarregar a aba. Antes de qualquer saída,
 * `aoSair` permite gravar a cópia local imediatamente.
 */
export function useProtecaoSaida(sujo: boolean, aoSair?: () => void) {
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      sujo && (currentLocation.pathname !== nextLocation.pathname || currentLocation.search !== nextLocation.search),
  );

  useEffect(() => {
    if (!sujo) return undefined;
    const aoDescarregar = (evento: BeforeUnloadEvent) => {
      aoSair?.();
      evento.preventDefault();
      // Navegadores legados exigem returnValue para mostrar o aviso padrão.
      evento.returnValue = "";
    };
    window.addEventListener("beforeunload", aoDescarregar);
    return () => window.removeEventListener("beforeunload", aoDescarregar);
  }, [sujo, aoSair]);

  useEffect(() => {
    if (blocker.state === "blocked") {
      aoSair?.();
    }
  }, [blocker.state, aoSair]);

  return blocker;
}
