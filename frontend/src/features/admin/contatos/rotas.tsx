import { Navigate, Route, Routes } from "react-router-dom";
import DetalheContatoPage from "./DetalheContatoPage";
import ListaContatosPage from "./ListaContatosPage";
import { ROTA_CONTATOS } from "./tipos";

/**
 * Rotas do módulo de contatos (spec 028). Montar em `contatos/*` dentro do ramo `/admin`:
 * índice = lista; `:protocolo` = detalhe.
 */
export function ContatosRoutes() {
  return (
    <Routes>
      <Route index element={<ListaContatosPage />} />
      <Route path=":protocolo" element={<DetalheContatoPage />} />
      <Route path="*" element={<Navigate to={ROTA_CONTATOS} replace />} />
    </Routes>
  );
}

export default ContatosRoutes;
