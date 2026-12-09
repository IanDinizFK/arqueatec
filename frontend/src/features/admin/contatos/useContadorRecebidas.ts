import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { chavesContatosAdmin, contarRecebidas } from "./api";

export const INTERVALO_CONTADOR_MS = 60_000;

function abaVisivel(): boolean {
  return typeof document === "undefined" || document.visibilityState === "visible";
}

/**
 * Quantidade de solicitações `RECEBIDA` (AC-028-013). Atualiza a cada 60 s apenas com a aba visível
 * e compartilha o cache com a página inicial do painel. Retorna a query com `data = totalElements`.
 */
export function useContadorRecebidas() {
  const [visivel, setVisivel] = useState(abaVisivel);

  useEffect(() => {
    const aoMudar = () => setVisivel(abaVisivel());
    document.addEventListener("visibilitychange", aoMudar);
    return () => document.removeEventListener("visibilitychange", aoMudar);
  }, []);

  return useQuery({
    queryKey: chavesContatosAdmin.contador,
    queryFn: ({ signal }) => contarRecebidas(signal),
    select: (pagina) => pagina.totalElements,
    staleTime: 30_000,
    gcTime: 5 * 60_000,
    refetchInterval: visivel ? INTERVALO_CONTADOR_MS : false,
    refetchIntervalInBackground: false,
  });
}
