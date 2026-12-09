import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { QueryClientProvider } from "@tanstack/react-query";
import App from "./App.tsx";
import { ThemeProvider, CssBaseline } from "@mui/material";
import theme, { COLOR_SCHEME_STORAGE_KEY } from "./theme";
import { GlobalThemeStyles } from "./theme/GlobalThemeStyles";
import { queryClient } from "./features/queimadas/api/query-client";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <ThemeProvider theme={theme} defaultMode="system" modeStorageKey={COLOR_SCHEME_STORAGE_KEY}>
        <CssBaseline />
        <GlobalThemeStyles />
        <App />
      </ThemeProvider>
    </QueryClientProvider>
  </StrictMode>
);
