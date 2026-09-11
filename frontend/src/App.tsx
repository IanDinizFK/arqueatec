import { BrowserRouter, Routes, Route } from "react-router-dom";
import Home from "./pages/Home";
import QuemSomos from "./pages/QuemSomos";
import TecnologiaNoFire from "./pages/TecnologiaNoFire";
import ResultadosEmCampo from "./pages/ResultadosEmCampo";
import FaleComArqueatec from "./pages/FaleComArqueatec";
import NotFound from "./pages/NotFound";
import NoticiaDetalhe from "./pages/NoticiaDetalhe";
import Layout from "./components/Layout";
import ScrollToTop from "./components/ScrollToTop";

export function AppRoutes() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/home" element={<Home />} />
        <Route path="/quem-somos" element={<QuemSomos />} />
        <Route path="/tecnologia-exclusiva" element={<TecnologiaNoFire />} />
        <Route path="/resultados-em-campo" element={<ResultadosEmCampo />} />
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
