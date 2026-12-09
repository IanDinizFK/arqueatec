import { createContext, useContext } from "react";
import type { EstadoSessao } from "./session";

export interface AuthContextValue {
  readonly sessao: EstadoSessao;
  login(email: string, senha: string): Promise<void>;
  logout(): Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

/** Chaves de cache com dados administrativos; a de contatos contém PII (AC-028-012). */
export const ADMIN_QUERY_KEY = ["admin"] as const;

export function useAuth(): AuthContextValue {
  const contexto = useContext(AuthContext);
  if (!contexto) {
    throw new Error("useAuth deve ser usado dentro de AuthProvider");
  }
  return contexto;
}
