import React from "react";
import { Link as RouterLink } from "react-router-dom";
import { Box, Button, Container, Paper, Stack, Typography } from "@mui/material";
import ScienceOutlinedIcon from "@mui/icons-material/ScienceOutlined";
import AssessmentOutlinedIcon from "@mui/icons-material/AssessmentOutlined";
import ContactPhoneOutlinedIcon from "@mui/icons-material/ContactPhoneOutlined";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import { ScrollReveal } from "../../components/common/ScrollReveal";
import { useI18n } from "../../i18n/useI18n";
import { ax, tint } from "../../theme";

/**
 * AboutCtas
 * Bloco de encaminhamento institucional para Tecnologia Exclusiva, Resultados em Campo e Contato.
 * Atende a AC-006: oferece destinos válidos sem duplicação ou dispersão de escopo.
 */
export const AboutCtas: React.FC = () => {
  const { messages } = useI18n();
  return (
    <Box
      component="section"
      aria-labelledby="about-ctas-heading"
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
              bgcolor: ax.inverseBg, // Deep Navy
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
              background: `radial-gradient(circle at 100% 0%, ${ax.inverseAccent} 0%, transparent 60%)`,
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
                  color: ax.inverseAccent, // Sky 400
                }}
              >
                {messages.content["about.ctaEyebrow"]}
              </Typography>

              <Typography
                variant="h2"
                id="about-ctas-heading"
                sx={{
                  fontSize: { xs: "1.75rem", sm: "2.25rem", md: "2.5rem" },
                  fontWeight: 700,
                  color: ax.inverseText,
                  lineHeight: 1.25,
                  textWrap: "balance",
                }}
              >
                {messages.content["about.ctaTitle"]}
              </Typography>

              <Typography
                variant="body1"
                sx={{
                  color: ax.inverseMuted,
                  fontSize: { xs: "1rem", sm: "1.125rem" },
                  lineHeight: 1.6,
                }}
              >
                {messages.content["about.ctaDescription"]}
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
                aria-label={messages.content["about.ctaTechnologyAria"]}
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
                {messages.content["about.ctaTechnology"]}
              </Button>

              <Button
                component={RouterLink}
                to="/resultados-em-campo"
                variant="outlined"
                size="large"
                startIcon={<AssessmentOutlinedIcon aria-hidden="true" />}
                aria-label={messages.content["about.ctaFieldAria"]}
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
                {messages.content["about.ctaField"]}
              </Button>

              <Button
                component={RouterLink}
                to="/fale-com-a-arqueatec"
                variant="outlined"
                size="large"
                startIcon={<ContactPhoneOutlinedIcon aria-hidden="true" />}
                aria-label={messages.content["about.ctaContactAria"]}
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
                {messages.content["about.ctaContact"]}
              </Button>
            </Stack>
          </Stack>
          </Paper>
        </ScrollReveal>
      </Container>
    </Box>
  );
};

export default AboutCtas;
