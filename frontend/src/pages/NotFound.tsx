import React from "react";
import { Link as RouterLink } from "react-router-dom";
import { Button, Container, Typography, Stack } from "@mui/material";
import HomeIcon from "@mui/icons-material/Home";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";

const NotFound: React.FC = () => {
  return (
    <Container
      maxWidth="md"
      sx={{
        py: { xs: 8, md: 12 },
        textAlign: "center",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        minHeight: "50vh",
      }}
    >
      <Typography
        variant="overline"
        sx={{
          color: "primary.main",
          fontWeight: 700,
          letterSpacing: 2,
          fontSize: { xs: "0.875rem", md: "1rem" },
        }}
      >
        Erro 404
      </Typography>

      <Typography
        component="h1"
        variant="h3"
        sx={{
          fontWeight: 800,
          color: "text.primary",
          mt: 1,
          mb: 2,
          fontSize: { xs: "1.75rem", sm: "2.25rem", md: "2.75rem" },
          textWrap: "balance",
        }}
      >
        Página não encontrada
      </Typography>

      <Typography
        variant="body1"
        sx={{
          color: "text.secondary",
          maxWidth: 540,
          mb: 4,
          lineHeight: 1.6,
          textWrap: "pretty",
        }}
      >
        O endereço que você tentou acessar não existe ou foi alterado. Utilize a navegação principal ou retorne à página inicial.
      </Typography>

      <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
        <Button
          component={RouterLink}
          to="/home"
          variant="contained"
          startIcon={<HomeIcon aria-hidden="true" />}
          sx={{
            py: 1.25,
            px: 3,
            fontWeight: 600,
            borderRadius: 2,
            minHeight: 48,
            "&:focus-visible": {
              outline: "3px solid #1976d2",
              outlineOffset: 2,
            },
          }}
        >
          Ir para a Página Inicial
        </Button>
        <Button
          onClick={() => window.history.back()}
          variant="outlined"
          startIcon={<ArrowBackIcon aria-hidden="true" />}
          sx={{
            py: 1.25,
            px: 3,
            fontWeight: 600,
            borderRadius: 2,
            minHeight: 48,
            "&:focus-visible": {
              outline: "3px solid #1976d2",
              outlineOffset: 2,
            },
          }}
        >
          Voltar à página anterior
        </Button>
      </Stack>
    </Container>
  );
};

export default NotFound;
