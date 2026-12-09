import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, Navigate, RouterProvider } from "react-router-dom";
import { QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider, CssBaseline } from "@mui/material";
import theme, { COLOR_SCHEME_STORAGE_KEY } from "./theme";
import { GlobalThemeStyles } from "./theme/GlobalThemeStyles";
import { queryClient } from "./features/queimadas/api/query-client";
import AdminApp from "./features/admin/AdminApp";

const router = createBrowserRouter([
  { path: "/admin/*", element: <AdminApp /> },
  { path: "*", element: <Navigate to="/admin" replace /> },
]);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <ThemeProvider theme={theme} defaultMode="light" modeStorageKey={COLOR_SCHEME_STORAGE_KEY}>
        <CssBaseline />
        <GlobalThemeStyles />
        <RouterProvider router={router} />
      </ThemeProvider>
    </QueryClientProvider>
  </StrictMode>,
);
