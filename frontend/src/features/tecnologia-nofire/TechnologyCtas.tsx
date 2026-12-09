import React from "react";
import { Link as RouterLink } from "react-router-dom";
import { Box, Button, Container, Paper, Stack, Typography } from "@mui/material";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import ContactPhoneOutlinedIcon from "@mui/icons-material/ContactPhoneOutlined";
import AssessmentOutlinedIcon from "@mui/icons-material/AssessmentOutlined";
import { ScrollReveal } from "../../components/common/ScrollReveal";
import { useI18n } from "../../i18n/useI18n";
import { ax, tint } from "../../theme";

/**
 * TechnologyCtas
 * Bloco de encaminhamento seguro para aprofundamento em Resultados em Campo e Contato Institucional.
 * Atende a AC-003 (encaminha para evidência publicada sem alegação infundada) e AC-006 (destinos válidos).
 */
export const TechnologyCtas: React.FC = () => {
  const { messages } = useI18n();
  const content = messages.technology.localized;
  return (
    <Box
      component="section"
      aria-labelledby="technology-cta-heading"
      sx={{
        py: { xs: 8, md: 12 },
        bgcolor: ax.surface,
      }}
    >
      <Container maxWidth="lg">
        <ScrollReveal variant="fadeUp" threshold={0.1}>
          <Paper
            elevation={0}
            sx={{
              p: { xs: 4, sm: 6, md: 8 },
              borderRadius: 4,
              bgcolor: ax.inverseBg, // Deep Navy institucional
              color: ax.inverseText,
              border: "1px solid",
              borderColor: ax.inverseBorder,
              position: "relative",
              overflow: "hidden",
              transition: "border-color 0.25s ease, box-shadow 0.25s ease",
              "&:hover": {
                borderColor: tint(ax.inverseAccent, 35),
                boxShadow: `0 20px 45px ${ax.shadow}`,
              },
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
              background: `radial-gradient(circle at 100% 0%, ${ax.inverseAccent} 0%, transparent 60%)`,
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
                  color: ax.inverseAccent, // Sky 400
                }}
              >
                {messages.content["technology.ctaEyebrow"]}
              </Typography>

              <Typography
                variant="h2"
                id="technology-cta-heading"
                sx={{
                  fontSize: { xs: "1.75rem", sm: "2.25rem", md: "2.5rem" },
                  fontWeight: 700,
                  color: ax.inverseText,
                  lineHeight: 1.25,
                  textWrap: "balance",
                }}
              >
                {messages.content["technology.ctaTitle"]}
              </Typography>

              <Typography
                variant="body1"
                sx={{
                  color: ax.inverseMuted, // Slate 300
                  fontSize: { xs: "1rem", sm: "1.125rem" },
                  lineHeight: 1.6,
                  textWrap: "pretty",
                }}
              >
                {content.ctaDescription}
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
                aria-label={content.ctaResultsAria}
                sx={{
                  minHeight: 48,
                  px: 3.5,
                  bgcolor: ax.inverseAccent,
                  color: ax.onAccent,
                  fontWeight: 600,
                  borderRadius: 2,
                  boxShadow: `0 4px 14px 0 ${tint(ax.inverseAccent, 35)}`,
                  "&:hover": {
                    bgcolor: ax.accentHover,
                  },
                  "&:focus-visible": {
                    outline: `3px solid ${ax.inverseText}`,
                    outlineOffset: 2,
                  },
                }}
              >
                {content.ctaResults}
              </Button>

              <Button
                component={RouterLink}
                to="/fale-com-a-arqueatec"
                variant="outlined"
                size="large"
                startIcon={<ContactPhoneOutlinedIcon aria-hidden="true" />}
                aria-label={content.ctaContactAria}
                sx={{
                  minHeight: 48,
                  px: 3,
                  borderColor: tint(ax.inverseText, 40),
                  color: ax.inverseText,
                  fontWeight: 600,
                  borderRadius: 2,
                  "&:hover": {
                    borderColor: ax.inverseText,
                    bgcolor: tint(ax.inverseText, 8),
                  },
                  "&:focus-visible": {
                    outline: `3px solid ${ax.inverseText}`,
                    outlineOffset: 2,
                  },
                }}
              >
                {content.ctaContact}
              </Button>
            </Stack>
          </Stack>
        </Paper>
        </ScrollReveal>
      </Container>
    </Box>
  );
};

export default TechnologyCtas;
