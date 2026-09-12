import { QueryClient } from "@tanstack/react-query";
import { ApiClientError } from "../../../lib/api";

/**
 * Cria e configura a instância do QueryClient para a aplicação e para a feature QueimadasR.
 * 
 * Políticas:
 * - staleTime: 5 minutos (evita requisições redundantes durante navegação)
 * - gcTime: 30 minutos (mantém cache em memória para navegação rápida)
 * - retry: apenas para erros transitórios (rede / 5xx), nunca para erros 4xx (400, 404, 413, 429)
 * - refetchOnWindowFocus: false (evita surtos de requisições ao alternar abas)
 */
export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 5 * 60 * 1000, // 5 minutos
        gcTime: 30 * 60 * 1000, // 30 minutos
        refetchOnWindowFocus: false,
        retry: (failureCount, error) => {
          // Limite máximo de 2 tentativas
          if (failureCount >= 2) {
            return false;
          }

          // Nunca retentar erros 4xx de cliente
          if (error instanceof ApiClientError) {
            if (error.status >= 400 && error.status < 500) {
              return false;
            }
          }

          return true;
        },
      },
      mutations: {
        retry: false,
      },
    },
  });
}

export const queryClient = createQueryClient();
