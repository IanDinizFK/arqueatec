import React from "react";
import { Link as RouterLink } from "react-router-dom";
import {
  Box,
  Button,
  Container,
  Paper,
  Stack,
  Typography,
  alpha,
} from "@mui/material";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import AgricultureOutlinedIcon from "@mui/icons-material/AgricultureOutlined";
import ContactMailOutlinedIcon from "@mui/icons-material/ContactMailOutlined";
import { HOME_APPROVED_CONTENT } from "../../features/home/home-content";
import { ScrollReveal } from "../common/ScrollReveal";

/**
 * HomeFieldHighlightCard
 * Bloco de destaque de resultados em campo com revelação independente.
 */
export const HomeFieldHighlightCard: React.FC = () => {
  const { fieldHighlight } = HOME_APPROVED_CONTENT;

  return (
    <ScrollReveal variant="fadeUp" threshold={0.1}>
      <Box component="article" aria-labelledby="field-highlight-title">
        <Paper
          elevation={0}
          sx={{
            p: { xs: 4, sm: 5, md: 6 },
            borderRadius: 4,
            bgcolor: "#0f172a", // Slate 900
            color: "#ffffff",
            position: "relative",
            overflow: "hidden",
            border: "1px solid",
            borderColor: alpha("#ffffff", 0.1),
            transition: "border-color 0.25s ease, transform 0.25s ease",
            "&:hover": {
              borderColor: alpha("#22c55e", 0.35),
            },
          }}
        >
          <Stack
            direction={{ xs: "column", md: "row" }}
            spacing={{ xs: 4, md: 6 }}
            alignItems={{ xs: "flex-start", md: "center" }}
            justifyContent="space-between"
          >
            <Stack spacing={2} sx={{ maxWidth: "680px" }}>
              <Stack direction="row" alignItems="center" spacing={1}>
                <AgricultureOutlinedIcon
                  aria-hidden="true"
                  sx={{ color: "#4ade80", fontSize: 20 }}
                />
                <Typography
                  variant="caption"
                  component="span"
                  sx={{
                    fontWeight: 700,
                    letterSpacing: "0.08em",
                    textTransform: "uppercase",
                    color: "#4ade80", // Green 400
                  }}
                >
                  {fieldHighlight.eyebrow}
                </Typography>
              </Stack>

              <Typography
                variant="h3"
                id="field-highlight-title"
                sx={{
                  fontSize: { xs: "1.5rem", sm: "1.875rem", md: "2.25rem" },
                  fontWeight: 700,
                  color: "#ffffff",
                  lineHeight: 1.25,
                  textWrap: "balance",
                }}
              >
                {fieldHighlight.title}
              </Typography>

              <Typography
                variant="body1"
                sx={{
                  color: "#94a3b8", // Slate 400
                  fontSize: { xs: "1rem", sm: "1.1rem" },
                  lineHeight: 1.6,
                  textWrap: "pretty",
                }}
              >
                {fieldHighlight.description}
              </Typography>
            </Stack>

            <Box sx={{ flexShrink: 0, width: { xs: "100%", md: "auto" } }}>
              <Button
                component={RouterLink}
                to={fieldHighlight.href}
                variant="contained"
                size="large"
                endIcon={<ArrowForwardRoundedIcon aria-hidden="true" />}
                aria-label={`${fieldHighlight.actionLabel || "Acessar"}: aprofundar resultados em campo`}
                sx={{
                  minHeight: 48,
                  width: { xs: "100%", md: "auto" },
                  px: 3.5,
                  bgcolor: "#22c55e", // Green 500
                  color: "#0f172a",
                  fontWeight: 700,
                  borderRadius: 2,
                  "&:hover": {
                    bgcolor: "#16a34a",
                  },
                  "&:focus-visible": {
                    outline: "3px solid #ffffff",
                    outlineOffset: 2,
                  },
                }}
              >
                {fieldHighlight.actionLabel || "Explorar Resultados"}
              </Button>
            </Box>
          </Stack>
        </Paper>
      </Box>
    </ScrollReveal>
  );
};

/**
 * HomeConnectionCard
 * Bloco de conexão institucional e contato com revelação independente.
 */
export const HomeConnectionCard: React.FC = () => {
  const { connection } = HOME_APPROVED_CONTENT;

  return (
    <ScrollReveal variant="fadeUp" threshold={0.1}>
      <Box
        component="article"
        aria-labelledby="connection-title"
        sx={{
          p: { xs: 4, sm: 6 },
          borderRadius: 3,
          bgcolor: "#f1f5f9", // Slate 100
          border: "1px solid",
          borderColor: "#cbd5e1",
          textAlign: { xs: "left", sm: "center" },
        }}
      >
        <Stack
          spacing={2.5}
          alignItems={{ xs: "flex-start", sm: "center" }}
          sx={{ maxWidth: "720px", mx: "auto" }}
        >
          <Stack direction="row" alignItems="center" spacing={1}>
            <ContactMailOutlinedIcon
              aria-hidden="true"
              sx={{ color: "primary.main", fontSize: 20 }}
            />
            <Typography
              variant="caption"
              component="span"
              sx={{
                fontWeight: 700,
                letterSpacing: "0.08em",
                textTransform: "uppercase",
                color: "text.secondary",
              }}
            >
              {connection.eyebrow}
            </Typography>
          </Stack>

          <Typography
            variant="h3"
            id="connection-title"
            sx={{
              fontSize: { xs: "1.5rem", sm: "2rem" },
              fontWeight: 700,
              color: "text.primary",
              lineHeight: 1.3,
              textWrap: "balance",
            }}
          >
            {connection.title}
          </Typography>

          <Typography
            variant="body1"
            sx={{
              color: "text.secondary",
              fontSize: { xs: "1rem", sm: "1.1rem" },
              lineHeight: 1.6,
              textWrap: "pretty",
            }}
          >
            {connection.description}
          </Typography>

          <Box sx={{ pt: 1, width: { xs: "100%", sm: "auto" } }}>
            <Button
              component={RouterLink}
              to={connection.action.href}
              variant="contained"
              size="large"
              endIcon={<ArrowForwardRoundedIcon aria-hidden="true" />}
              aria-label={`${connection.action.label}: entrar em contato com a equipe`}
              sx={{
                minHeight: 48,
                width: { xs: "100%", sm: "auto" },
                px: 4,
                bgcolor: "primary.main",
                fontWeight: 600,
                borderRadius: 2,
                boxShadow: 2,
                "&:hover": {
                  bgcolor: "primary.dark",
                },
                "&:focus-visible": {
                  outline: "3px solid #1976d2",
                  outlineOffset: 2,
                },
              }}
            >
              {connection.action.label}
            </Button>
          </Box>
        </Stack>
      </Box>
    </ScrollReveal>
  );
};

/**
 * HomeDeepLinks
 * Encapsula os blocos da narrativa pós-credibilidade com ScrollReveal sob demanda.
 */
export const HomeDeepLinks: React.FC = () => {
  return (
    <Box
      component="section"
      aria-labelledby="deep-links-heading"
      sx={{
        py: { xs: 8, md: 12 },
        bgcolor: "#ffffff",
      }}
    >
      <Container maxWidth="lg">
        <Stack spacing={{ xs: 8, md: 10 }}>
          {/* Título visualmente sutil para landmark acessível */}
          <ScrollReveal variant="fadeUp">
            <Typography
              variant="h2"
              id="deep-links-heading"
              sx={{
                fontSize: { xs: "1.75rem", sm: "2.25rem" },
                fontWeight: 700,
                color: "text.primary",
                letterSpacing: "-0.01em",
                textWrap: "balance",
              }}
            >
              Aprofundamento & Aplicação Prática
            </Typography>
          </ScrollReveal>

          {/* 1. Bloco: Campo em Destaque */}
          <HomeFieldHighlightCard />

          {/* 2. Bloco de Conexão Institucional */}
          <HomeConnectionCard />
        </Stack>
      </Container>
    </Box>
  );
};

export default HomeDeepLinks;
