import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { QueryClientProvider } from "@tanstack/react-query";
import App from "./App.tsx";
import { ThemeProvider, CssBaseline, GlobalStyles } from "@mui/material";
import theme from "./theme";
import { queryClient } from "./features/queimadas/api/query-client";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
      <GlobalStyles
        styles={{
          "html, body, #root": { height: "100%" },
          body: {
            margin: 0,
            backgroundColor: "#f7f8fa",
            WebkitFontSmoothing: "antialiased",
            MozOsxFontSmoothing: "grayscale",
          },
          a: { color: "inherit", textDecoration: "none" },
          img: { maxWidth: "100%", display: "block" },
          "*": { boxSizing: "border-box" },
          "::selection": { background: "#1976d2", color: "#fff" },
          "::-webkit-scrollbar": { width: 10, height: 10 },
          "::-webkit-scrollbar-thumb": {
            backgroundColor: "#c5cbd3",
            borderRadius: 8,
          },
          "::-webkit-scrollbar-track": { backgroundColor: "transparent" },
          ".container": {
            maxWidth: 1200,
            margin: "0 auto",
            padding: "0 16px",
          },
          /* Foco visível obrigatório em elementos interativos (AC-003) */
          ":focus-visible": {
            outline: "2px solid #1976d2",
            outlineOffset: "2px",
          },
          /* Redução de movimento respeitando preferência do usuário (AC-006) */
          "@media (prefers-reduced-motion: reduce)": {
            "*, *::before, *::after": {
              animationDuration: "0.01ms !important",
              animationIterationCount: "1 !important",
              transitionDuration: "0.01ms !important",
              scrollBehavior: "auto !important",
            },
          },
        }}
      />
      <App />
    </ThemeProvider>
    </QueryClientProvider>
  </StrictMode>
);
