import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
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

const Queimadas = lazy(() => import("./pages/Queimadas"));

export function AppRoutes() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/home" element={<Home />} />
        <Route path="/quem-somos" element={<QuemSomos />} />
        <Route path="/tecnologia-exclusiva" element={<TecnologiaNoFire />} />
        <Route path="/resultados-em-campo" element={<ResultadosEmCampo />} />
        <Route
          path="/queimadas"
          element={
            <Suspense
              fallback={
                <Box
                  role="status"
                  aria-label="Carregando QueimadasR"
                  sx={{
                    minHeight: "60vh",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    backgroundColor: "#0B0F19",
                  }}
                >
                  <CircularProgress sx={{ color: "#F59E0B" }} />
                </Box>
              }
            >
              <Queimadas />
            </Suspense>
          }
        />
        <Route path="/fale-com-a-arqueatec" element={<FaleComArqueatec />} />
        <Route path="/noticias/:noticiaId" element={<NoticiaDetalhe />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Layout>
  );
}

function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <AppRoutes />
    </BrowserRouter>
  );
}

export default App;
