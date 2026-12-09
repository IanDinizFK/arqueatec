import { useEffect, useMemo, useSyncExternalStore, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  assinarSessao,
  CANAL_ADMIN,
  encerrarSessaoLocal,
  getEstadoSessao,
  login as loginSessao,
  logout as logoutSessao,
  refreshSession,
} from "./session";
import { ADMIN_QUERY_KEY, AuthContext, type AuthContextValue } from "./useAuth";

/**
 * Provê o estado de autenticação resolvido ao ramo `/admin` (constituição: Context para auth).
 * No primeiro render tenta restaurar a sessão via cookie de refresh.
 */
export function AuthProvider({ children }: { readonly children: ReactNode }) {
  const queryClient = useQueryClient();
  const sessao = useSyncExternalStore(assinarSessao, getEstadoSessao, getEstadoSessao);

  useEffect(() => {
    if (getEstadoSessao().status === "carregando") {
      void refreshSession();
    }
  }, []);

  useEffect(() => {
    if (sessao.status === "anonimo") {
      queryClient.removeQueries({ queryKey: [...ADMIN_QUERY_KEY, "contatos"] });
      queryClient.removeQueries({ queryKey: ADMIN_QUERY_KEY });
      // Resultados de mutações (ex.: CSV de contatos, DTO alterado) também contêm dados pessoais.
      queryClient.getMutationCache().clear();
    }
  }, [sessao.status, queryClient]);

  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") {
      return undefined;
    }
    const canal = new BroadcastChannel(CANAL_ADMIN);
    canal.onmessage = (evento: MessageEvent<{ tipo?: string }>) => {
      if (evento.data?.tipo === "logout") {
        encerrarSessaoLocal();
      }
    };
    return () => canal.close();
  }, []);

  const valor = useMemo<AuthContextValue>(
    () => ({
      sessao,
      login: loginSessao,
      logout: logoutSessao,
    }),
    [sessao],
  );

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}
