import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import Box from "@mui/material/Box";
import CircularProgress from "@mui/material/CircularProgress";
import { ListaNoticiasPage } from "./lista/ListaNoticiasPage";

/** O editor (Tiptap) fica em chunk próprio, carregado só ao abrir uma notícia (plano 027 §10). */
const EditorNoticiaPage = lazy(() => import("./editor/EditorNoticiaPage"));

function CarregandoEditor() {
  return (
    <Box role="status" aria-label="Carregando editor" sx={{ minHeight: "60vh", display: "grid", placeItems: "center" }}>
      <CircularProgress />
    </Box>
  );
}

export function NoticiasRoutes() {
  return (
    <Routes>
      <Route index element={<ListaNoticiasPage />} />
      <Route
        path="nova"
        element={
          <Suspense fallback={<CarregandoEditor />}>
            <EditorNoticiaPage />
          </Suspense>
        }
      />
      <Route
        path=":publicId"
        element={
          <Suspense fallback={<CarregandoEditor />}>
            <EditorNoticiaPage />
          </Suspense>
        }
      />
      <Route path="*" element={<Navigate to="/admin/noticias" replace />} />
    </Routes>
  );
}

export default NoticiasRoutes;
