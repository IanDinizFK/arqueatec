import React from "react";
import type { ReactNode } from "react";
import { Box, Toolbar } from "@mui/material";
import Header from "./Header";
import Footer from "./Footer";

interface LayoutProps {
  children: ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        minHeight: "100vh",
        backgroundColor: "#f8f9fa",
        position: "relative",
      }}
    >
      {/* Skip-link acessível para navegação por teclado (WCAG 2.1 AA / AC-003) */}
      <Box
        component="a"
        href="#main-content"
        sx={{
          position: "absolute",
          left: -9999,
          top: 16,
          zIndex: 9999,
          px: 2,
          py: 1.5,
          bgcolor: "primary.main",
          color: "#ffffff",
          borderRadius: 1,
          fontWeight: 700,
          textDecoration: "none",
          fontSize: "0.875rem",
          "&:focus, &:focus-visible": {
            left: 16,
            outline: "3px solid #000000",
            boxShadow: "0 4px 12px rgba(0,0,0,0.25)",
          },
        }}
      >
        Pular para o conteúdo principal
      </Box>

      <Header />

      {/* Espaçador sincronizado com a altura do AppBar fixo para evitar CLS */}
      <Toolbar sx={{ minHeight: { xs: 64, sm: 72 } }} />

      <Box
        component="main"
        id="main-content"
        tabIndex={-1}
        sx={{
          flexGrow: 1,
          display: "flex",
          flexDirection: "column",
          width: "100%",
          outline: "none",
        }}
      >
        {children}
      </Box>

      <Footer />
    </Box>
  );
};

export default Layout;
