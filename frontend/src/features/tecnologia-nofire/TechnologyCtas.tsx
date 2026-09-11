import React from "react";
import { Link as RouterLink } from "react-router-dom";
import { Box, Button, Container, Paper, Stack, Typography, alpha } from "@mui/material";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import ContactPhoneOutlinedIcon from "@mui/icons-material/ContactPhoneOutlined";
import AssessmentOutlinedIcon from "@mui/icons-material/AssessmentOutlined";

/**
 * TechnologyCtas
 * Bloco de encaminhamento seguro para aprofundamento em Resultados em Campo e Contato Institucional.
 * Atende a AC-003 (encaminha para evidência publicada sem alegação infundada) e AC-006 (destinos válidos).
 */
export const TechnologyCtas: React.FC = () => {
  return (
    <Box
      component="section"
      aria-labelledby="technology-cta-heading"
      sx={{
        py: { xs: 8, md: 12 },
        bgcolor: "#ffffff",
      }}
    >
      <Container maxWidth="lg">
        <Paper
          elevation={0}
          sx={{
            p: { xs: 4, sm: 6, md: 8 },
            borderRadius: 4,
            bgcolor: "#0a192f", // Deep Navy institucional
            color: "#ffffff",
            border: "1px solid",
            borderColor: alpha("#ffffff", 0.12),
            position: "relative",
            overflow: "hidden",
          }}
        >
          {/* Fundo sutil para efeito visual orgânico */}
          <Box
            aria-hidden="true"
            sx={{
              position: "absolute",
              top: 0,
              right: 0,
              bottom: 0,
              width: "50%",
              opacity: 0.1,
              background: "radial-gradient(circle at 100% 0%, #38bdf8 0%, transparent 60%)",
              pointerEvents: "none",
            }}
          />

          <Stack spacing={{ xs: 4, md: 6 }} sx={{ position: "relative", zIndex: 1 }}>
            <Stack spacing={2} sx={{ maxWidth: "720px" }}>
              <Typography
                variant="caption"
                component="span"
                sx={{
                  fontWeight: 700,
                  letterSpacing: "0.08em",
                  textTransform: "uppercase",
                  color: "#38bdf8", // Sky 400
                }}
              >
                Aprofunde a Avaliação
              </Typography>

              <Typography
                variant="h2"
                id="technology-cta-heading"
                sx={{
                  fontSize: { xs: "1.75rem", sm: "2.25rem", md: "2.5rem" },
                  fontWeight: 700,
                  color: "#ffffff",
                  lineHeight: 1.25,
                  textWrap: "balance",
                }}
              >
                Da Teoria à Prática: Veja a Proteção no Campo
              </Typography>

              <Typography
                variant="body1"
                sx={{
                  color: "#cbd5e1", // Slate 300
                  fontSize: { xs: "1rem", sm: "1.125rem" },
                  lineHeight: 1.6,
                  textWrap: "pretty",
                }}
              >
                Acompanhe os casos e cenários práticos de contenção na seção de Resultados em Campo
                ou fale diretamente com nossa equipe para planejar a proteção de sua operação.
              </Typography>
            </Stack>

            {/* Grupo de CTAs com tamanhos acessíveis e foco visível */}
            <Stack
              direction={{ xs: "column", sm: "row" }}
              spacing={{ xs: 2, sm: 3 }}
              sx={{ width: { xs: "100%", sm: "auto" } }}
            >
              <Button
                component={RouterLink}
                to="/resultados-em-campo"
                variant="contained"
                size="large"
                startIcon={<AssessmentOutlinedIcon aria-hidden="true" />}
                endIcon={<ArrowForwardRoundedIcon aria-hidden="true" />}
                aria-label="Ver Resultados em Campo: acessar evidências e aplicações práticas"
                sx={{
                  minHeight: 48,
                  px: 3.5,
                  bgcolor: "#1976d2",
                  color: "#ffffff",
                  fontWeight: 600,
                  borderRadius: 2,
                  boxShadow: "0 4px 14px 0 rgba(25, 118, 210, 0.35)",
                  "&:hover": {
                    bgcolor: "#1565c0",
                  },
                  "&:focus-visible": {
                    outline: "3px solid #ffffff",
                    outlineOffset: 2,
                  },
                }}
              >
                Ver Resultados em Campo
              </Button>

              <Button
                component={RouterLink}
                to="/fale-com-a-arqueatec"
                variant="outlined"
                size="large"
                startIcon={<ContactPhoneOutlinedIcon aria-hidden="true" />}
                aria-label="Fale com a Arqueatec: canais de contato e consultoria técnica"
                sx={{
                  minHeight: 48,
                  px: 3,
                  borderColor: alpha("#ffffff", 0.4),
                  color: "#ffffff",
                  fontWeight: 600,
                  borderRadius: 2,
                  "&:hover": {
                    borderColor: "#ffffff",
                    bgcolor: alpha("#ffffff", 0.08),
                  },
                  "&:focus-visible": {
                    outline: "3px solid #ffffff",
                    outlineOffset: 2,
                  },
                }}
              >
                Fale com a Arqueatec
              </Button>
            </Stack>
          </Stack>
        </Paper>
      </Container>
    </Box>
  );
};

export default TechnologyCtas;
