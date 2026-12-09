import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import Box from "@mui/material/Box";
import CircularProgress from "@mui/material/CircularProgress";
import { useAuth } from "./useAuth";

/**
 * Guarda das rotas do painel (AC-025-001). É apenas UX: a autorização real é do backend.
 * Nada administrativo é renderizado (nem buscado) antes da sessão ser confirmada.
 */
export function RequireAdmin({ children }: { readonly children: ReactNode }) {
  const { sessao } = useAuth();
  const location = useLocation();

  if (sessao.status === "carregando") {
    return (
      <Box role="status" aria-label="Verificando sua sessão" sx={{ minHeight: "100vh", display: "grid", placeItems: "center" }}>
        <CircularProgress />
      </Box>
    );
  }

  if (sessao.status === "anonimo") {
    const destino = encodeURIComponent(`${location.pathname}${location.search}`);
    return <Navigate to={`/admin/login?destino=${destino}`} replace />;
  }

  return <>{children}</>;
}
