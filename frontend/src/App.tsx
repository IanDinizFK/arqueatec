import { lazy, Suspense } from "react";
import { createBrowserRouter, RouterProvider, Routes, Route } from "react-router-dom";
import Box from "@mui/material/Box";
import CircularProgress from "@mui/material/CircularProgress";
import Home from "./pages/Home";
import QuemSomos from "./pages/QuemSomos";
import TecnologiaNoFire from "./pages/TecnologiaNoFire";
import ResultadosEmCampo from "./pages/ResultadosEmCampo";
import FaleComArqueatec from "./pages/FaleComArqueatec";
import NotFound from "./pages/NotFound";
import NoticiaDetalhe from "./pages/NoticiaDetalhe";
import Layout from "./components/Layout";
import ScrollToTop from "./components/ScrollToTop";
import { I18nProvider } from "./i18n/I18nProvider";
import { ax } from "./theme";

function localizedRoute(path: string): string[] {
  return [path, `/en${path === "/" ? "" : path}`, `/es${path === "/" ? "" : path}`];
}

const Queimadas = lazy(() => import("./pages/Queimadas"));

/** Site público: cabeçalho, rodapé e rotas localizadas (pt/en/es). */
function PublicSite() {
  const queimadasRoute = (
    <Suspense
      fallback={
        <Box
          role="status"
          aria-label="Carregando Painel de Queimadas no Brasil"
          sx={{
            minHeight: "60vh",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: ax.inverseBg,
          }}
        >
          <CircularProgress sx={{ color: ax.inverseFire }} />
        </Box>
      }
    >
      <Queimadas />
    </Suspense>
  );

  return (
    <I18nProvider>
      <Layout>
        <Routes>
          {localizedRoute("/").map((path) => <Route key={path} path={path} element={<Home />} />)}
          {localizedRoute("/home").map((path) => <Route key={path} path={path} element={<Home />} />)}
          {localizedRoute("/quem-somos").map((path) => <Route key={path} path={path} element={<QuemSomos />} />)}
          {localizedRoute("/tecnologia-exclusiva").map((path) => <Route key={path} path={path} element={<TecnologiaNoFire />} />)}
          {localizedRoute("/resultados-em-campo").map((path) => <Route key={path} path={path} element={<ResultadosEmCampo />} />)}
          {localizedRoute("/queimadas").map((path) => <Route key={path} path={path} element={queimadasRoute} />)}
          {localizedRoute("/fale-com-a-arqueatec").map((path) => <Route key={path} path={path} element={<FaleComArqueatec />} />)}
          {localizedRoute("/noticias/:slug").map((path) => <Route key={path} path={path} element={<NoticiaDetalhe />} />)}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Layout>
    </I18nProvider>
  );
}

/** Rotas públicas, sem a aplicação administrativa no artefato. */
export function AppRoutes() {
  return <PublicSite />;
}

/**
 * Data router (spec 027, T-001): necessário para `useBlocker`, que protege alterações não salvas
 * no editor de notícias. As rotas continuam declaradas em `AppRoutes` (rotas descendentes).
 */
const router = createBrowserRouter([
  {
    path: "*",
    element: (
      <>
        <ScrollToTop />
        <AppRoutes />
      </>
    ),
  },
]);

function App() {
  return <RouterProvider router={router} />;
}

export default App;
