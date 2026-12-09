import { lazy, Suspense, useLayoutEffect } from "react";
import { Route, Routes } from "react-router-dom";
import Box from "@mui/material/Box";
import CircularProgress from "@mui/material/CircularProgress";
import { AuthProvider } from "./auth/AuthProvider";
import { RequireAdmin } from "./auth/RequireAdmin";
import { AdminLayout } from "./AdminLayout";
import AdminInicio from "./pages/AdminInicio";
import AdminLogin from "./pages/AdminLogin";
import PaginaIndisponivel from "./pages/PaginaIndisponivel";
import { useContadorRecebidas } from "./contatos/useContadorRecebidas";

const ContatosRoutes = lazy(() => import("./contatos/rotas"));
const NoticiasRoutes = lazy(() => import("./noticias/rotas"));

/** Menu do painel com a contagem de contatos `RECEBIDA` (AC-028-013), atualizada a cada 60 s. */
function LayoutComContador() {
  const recebidas = useContadorRecebidas();
  return <AdminLayout contadorContatos={recebidas.data} />;
}

function Carregando({ rotulo }: { readonly rotulo: string }) {
  return (
    <Box role="status" aria-label={rotulo} sx={{ minHeight: "40vh", display: "grid", placeItems: "center" }}>
      <CircularProgress />
    </Box>
  );
}

/**
 * Ramo `/admin/*` da SPA (spec 025). Carregado sob demanda e montado fora do `Layout` público
 * e dos prefixos de idioma. Notícias (027) e contatos (028) são carregados em chunks próprios.
 */
export default function AdminApp() {
  useLayoutEffect(() => {
    const raiz = document.documentElement;
    const anterior = raiz.getAttribute("data-theme");
    raiz.setAttribute("data-theme", "light");
    return () => {
      if (anterior === null) raiz.removeAttribute("data-theme");
      else raiz.setAttribute("data-theme", anterior);
    };
  }, []);

  return (
    <AuthProvider>
      <Routes>
        <Route path="login" element={<AdminLogin />} />
        <Route
          element={
            <RequireAdmin>
              <LayoutComContador />
            </RequireAdmin>
          }
        >
          <Route index element={<AdminInicio />} />
          <Route
            path="noticias/*"
            element={
              <Suspense fallback={<Carregando rotulo="Carregando notícias" />}>
                <NoticiasRoutes />
              </Suspense>
            }
          />
          <Route
            path="contatos/*"
            element={
              <Suspense fallback={<Carregando rotulo="Carregando contatos" />}>
                <ContatosRoutes />
              </Suspense>
            }
          />
          <Route
            path="*"
            element={<PaginaIndisponivel titulo="Página não encontrada" mensagem="Este endereço não existe no painel." />}
          />
        </Route>
      </Routes>
    </AuthProvider>
  );
}
