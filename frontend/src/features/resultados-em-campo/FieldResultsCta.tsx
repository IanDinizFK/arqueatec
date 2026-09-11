import React from "react";
import { Link as RouterLink } from "react-router-dom";
import { Box, Button, Container, Paper, Stack, Typography, alpha } from "@mui/material";
import ContactPhoneOutlinedIcon from "@mui/icons-material/ContactPhoneOutlined";
import ScienceOutlinedIcon from "@mui/icons-material/ScienceOutlined";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";

/**
 * FieldResultsCta
 * Bloco de encaminhamento seguro para contato institucional ou consulta técnica.
 * Atende a AC-002 e AC-006: não coleta dados na página e encaminha para rotas válidas.
 */
export const FieldResultsCta: React.FC = () => {
  return (
    <Box
      component="section"
      aria-labelledby="field-results-cta-heading"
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
          {/* Fundo sutil de ambientação */}
          <Box
            aria-hidden="true"
            sx={{
              position: "absolute",
              top: 0,
              right: 0,
              bottom: 0,
              width: "50%",
              opacity: 0.1,
              background: "radial-gradient(circle at 100% 0%, #10b981 0%, transparent 60%)",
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
                  color: "#34d399", // Emerald 400
                }}
              >
                Avaliação Customizada
              </Typography>

              <Typography
                variant="h2"
                id="field-results-cta-heading"
                sx={{
                  fontSize: { xs: "1.75rem", sm: "2.25rem", md: "2.5rem" },
                  fontWeight: 700,
                  color: "#ffffff",
                  lineHeight: 1.25,
                  textWrap: "balance",
                }}
              >
                Deseja planejar um ensaio ou avaliar sua propriedade?
              </Typography>

              <Typography
                variant="body1"
                sx={{
                  color: "#cbd5e1",
                  fontSize: { xs: "1rem", sm: "1.125rem" },
                  lineHeight: 1.6,
                  textWrap: "pretty",
                }}
              >
                Nossa equipe técnica atua diretamente com produtores rurais, usinas e gestores
                ambientais para desenhar perímetros de barreira adequados ao relevo, vegetação e risco local.
              </Typography>
            </Stack>

            {/* Ações com botões de tamanho de toque mínimo e foco visível */}
            <Stack
              direction={{ xs: "column", sm: "row" }}
              spacing={{ xs: 2, sm: 3 }}
              sx={{ width: { xs: "100%", sm: "auto" } }}
            >
              <Button
                component={RouterLink}
                to="/fale-com-a-arqueatec"
                variant="contained"
                size="large"
                startIcon={<ContactPhoneOutlinedIcon aria-hidden="true" />}
                endIcon={<ArrowForwardRoundedIcon aria-hidden="true" />}
                aria-label="Fale com a Arqueatec: entrar em contato com equipe técnica"
                sx={{
                  minHeight: 48,
                  px: 3.5,
                  bgcolor: "#059669",
                  color: "#ffffff",
                  fontWeight: 600,
                  borderRadius: 2,
                  boxShadow: "0 4px 14px 0 rgba(5, 150, 105, 0.35)",
                  "&:hover": {
                    bgcolor: "#047857",
                  },
                  "&:focus-visible": {
                    outline: "3px solid #ffffff",
                    outlineOffset: 2,
                  },
                }}
              >
                Fale com a Arqueatec
              </Button>

              <Button
                component={RouterLink}
                to="/tecnologia-exclusiva"
                variant="outlined"
                size="large"
                startIcon={<ScienceOutlinedIcon aria-hidden="true" />}
                aria-label="Ver Tecnologia Exclusiva NoFire: fundamentos científicos e funcionamento"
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
                Entenda a Tecnologia NoFire
              </Button>
            </Stack>
          </Stack>
        </Paper>
      </Container>
    </Box>
  );
};

export default FieldResultsCta;
