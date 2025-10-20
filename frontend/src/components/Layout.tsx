import React from "react";
import type { ReactNode } from "react";
import { Box, Container, Toolbar } from "@mui/material";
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
      }}
    >
      <Header />

      <Toolbar />

      <Container
        component="main"
        sx={{
          flexGrow: 1,
          py: 4,
        }}
      >
        {children}
      </Container>

      <Footer />
    </Box>
  );
};

export default Layout;
