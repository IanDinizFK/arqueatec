import React from "react";
import type { ReactNode } from "react";
import { Box, Toolbar } from "@mui/material";
import Header from "./Header";
import Footer from "./Footer";
import { useI18n } from "../i18n/useI18n";
import { ax } from "../theme";

interface LayoutProps {
  children: ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const { t } = useI18n();
  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        minHeight: "100vh",
        backgroundColor: ax.bgAlt,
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
          bgcolor: ax.accentSolid,
          color: ax.onAccent,
          borderRadius: 1,
          fontWeight: 700,
          textDecoration: "none",
          fontSize: "0.875rem",
          "&:focus, &:focus-visible": {
            left: 16,
            outline: `3px solid ${ax.text}`,
            boxShadow: `0 4px 12px ${ax.shadow}`,
          },
        }}
      >
        {t("common.skipToContent")}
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
