import React from "react";
import { Link as RouterLink } from "react-router-dom";
import { Box, Button, Container, Paper, Stack, Typography, alpha } from "@mui/material";
import ScienceOutlinedIcon from "@mui/icons-material/ScienceOutlined";
import AssessmentOutlinedIcon from "@mui/icons-material/AssessmentOutlined";
import ContactPhoneOutlinedIcon from "@mui/icons-material/ContactPhoneOutlined";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";

/**
 * AboutCtas
 * Bloco de encaminhamento institucional para Tecnologia Exclusiva, Resultados em Campo e Contato.
 * Atende a AC-006: oferece destinos válidos sem duplicação ou dispersão de escopo.
 */
export const AboutCtas: React.FC = () => {
  return (
    <Box
      component="section"
      aria-labelledby="about-ctas-heading"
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
            bgcolor: "#0a192f", // Deep Navy
            color: "#ffffff",
            border: "1px solid",
            borderColor: alpha("#ffffff", 0.12),
            position: "relative",
            overflow: "hidden",
          }}
        >
          {/* Ambientação gráfica sutil */}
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
            <Stack spacing={2} sx={{ maxWidth: "760px" }}>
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
                Conheça Mais
              </Typography>

              <Typography
                variant="h2"
                id="about-ctas-heading"
                sx={{
                  fontSize: { xs: "1.75rem", sm: "2.25rem", md: "2.5rem" },
                  fontWeight: 700,
                  color: "#ffffff",
                  lineHeight: 1.25,
                  textWrap: "balance",
                }}
              >
                Da Pesquisa Científica à Proteção Real
              </Typography>

              <Typography
                variant="body1"
                sx={{
                  color: "#cbd5e1",
                  fontSize: { xs: "1rem", sm: "1.125rem" },
                  lineHeight: 1.6,
                }}
              >
                Aprofunde os fundamentos físico-químicos da formulação NoFire, consulte os protocolos
                de campo realizados ou entre em contato com nossos especialistas para agendar uma apresentação técnica.
              </Typography>
            </Stack>

            {/* Ações com botões de tamanho de toque mínimo e foco visível */}
            <Stack
              direction={{ xs: "column", sm: "row" }}
              spacing={{ xs: 2, sm: 2.5 }}
              flexWrap="wrap"
              sx={{ width: "100%" }}
            >
              <Button
                component={RouterLink}
                to="/tecnologia-exclusiva"
                variant="contained"
                size="large"
                startIcon={<ScienceOutlinedIcon aria-hidden="true" />}
                endIcon={<ArrowForwardRoundedIcon aria-hidden="true" />}
                aria-label="Ver Tecnologia Exclusiva NoFire: ciência e mecanismo de ação"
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
                Ver Tecnologia Exclusiva
              </Button>

              <Button
                component={RouterLink}
                to="/resultados-em-campo"
                variant="outlined"
                size="large"
                startIcon={<AssessmentOutlinedIcon aria-hidden="true" />}
                aria-label="Ver Resultados em Campo: protocolos e evidências operacionais"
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
                Resultados em Campo
              </Button>

              <Button
                component={RouterLink}
                to="/fale-com-a-arqueatec"
                variant="outlined"
                size="large"
                startIcon={<ContactPhoneOutlinedIcon aria-hidden="true" />}
                aria-label="Fale com a Arqueatec: canais de contato e atendimento institucional"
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
                Fale Conosco
              </Button>
            </Stack>
          </Stack>
        </Paper>
      </Container>
    </Box>
  );
};

export default AboutCtas;
