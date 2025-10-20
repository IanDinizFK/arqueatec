import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import { ThemeProvider, CssBaseline, GlobalStyles } from "@mui/material";
import theme from "./theme";

createRoot(document.getElementById('root')!).render(
  <StrictMode>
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
        }}
      />
      <App />
    </ThemeProvider>
  </StrictMode>,
)
