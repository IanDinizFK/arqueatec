import React from "react";
import { Box, Container, Grid, Paper, Stack, Typography } from "@mui/material";
import OpacityOutlinedIcon from "@mui/icons-material/OpacityOutlined";
import ThermostatOutlinedIcon from "@mui/icons-material/ThermostatOutlined";
import ShieldOutlinedIcon from "@mui/icons-material/ShieldOutlined";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import { TECHNOLOGY_CONTENT } from "./technology-content";
import { ScrollReveal } from "../../components/common/ScrollReveal";
import { useI18n } from "../../i18n/useI18n";
import type { TechnologyStepMessageId } from "../../i18n/messages";
import { ax, tint } from "../../theme";

const STEP_ICONS: Record<string, React.ReactElement> = {
  "etapa-1-aplicacao": <OpacityOutlinedIcon aria-hidden="true" sx={{ fontSize: 24 }} />,
  "etapa-2-ativacao": <ThermostatOutlinedIcon aria-hidden="true" sx={{ fontSize: 24 }} />,
  "etapa-3-isolamento": <ShieldOutlinedIcon aria-hidden="true" sx={{ fontSize: 24 }} />,
};

const STEP_NUMBERS: Record<string, string> = {
  "etapa-1-aplicacao": "01",
  "etapa-2-ativacao": "02",
  "etapa-3-isolamento": "03",
};

/**
 * HowItWorksSection
 * Apresenta a sequência técnica de funcionamento do NoFire de forma pedagógica e estruturada.
 * Atende a AC-001 (distinção visual sequencial), AC-002 (cópia aprovada) e AC-004 (headings e teclado).
 */
export const HowItWorksSection: React.FC = () => {
  const { howItWorks } = TECHNOLOGY_CONTENT;
  const { messages } = useI18n();
  const content = messages.technology.localized;

  return (
    <Box
      component="section"
      aria-labelledby="how-it-works-heading"
      sx={{
        py: { xs: 8, md: 12 },
        bgcolor: ax.bgAlt, // Slate 50
        borderBottom: "1px solid",
        borderColor: "divider",
      }}
    >
      <Container maxWidth="lg">
        {/* Cabeçalho da seção com ScrollReveal */}
        <ScrollReveal variant="fadeUp">
          <Stack spacing={2} sx={{ maxWidth: "760px", mb: { xs: 5, md: 8 } }}>
            <Typography
              variant="caption"
              component="span"
              sx={{
                fontWeight: 700,
                letterSpacing: "0.08em",
                textTransform: "uppercase",
                color: "primary.main",
              }}
            >
              {messages.content["technology.howItWorksEyebrow"]}
            </Typography>

            <Typography
              variant="h2"
              id="how-it-works-heading"
              sx={{
                fontSize: { xs: "1.75rem", sm: "2.25rem", md: "2.5rem" },
                fontWeight: 700,
                color: "text.primary",
                letterSpacing: "-0.01em",
                lineHeight: 1.25,
                textWrap: "balance",
              }}
            >
              {messages.content["technology.howItWorksTitle"]}
            </Typography>

            <Typography
              variant="body1"
              sx={{
                fontSize: { xs: "1rem", sm: "1.125rem" },
                color: "text.secondary",
                lineHeight: 1.6,
                textWrap: "pretty",
              }}
            >
              {content.howItWorksDescription}
            </Typography>
          </Stack>
        </ScrollReveal>

        {/* Lista ordenada de passos com ScrollReveal escalonado */}
        <Box component="ol" sx={{ p: 0, m: 0, listStyle: "none" }}>
          <Grid container spacing={{ xs: 3, md: 4 }}>
            {howItWorks.map((step, index) => (
              <Grid size={{ xs: 12, md: 4 }} key={step.id} component="li">
                <ScrollReveal variant="fadeUp" delay={index * 0.15} sx={{ height: "100%" }}>
                  <Paper
                    elevation={0}
                    sx={{
                      p: { xs: 3.5, sm: 4 },
                      height: "100%",
                      display: "flex",
                      flexDirection: "column",
                      borderRadius: 3,
                      bgcolor: ax.surface,
                      border: "1px solid",
                      borderColor: ax.border,
                      position: "relative",
                      transition: "border-color 0.25s ease, box-shadow 0.25s ease, transform 0.25s ease",
                      "&:hover": {
                        borderColor: "primary.light",
                        boxShadow: `0 14px 30px -5px ${tint(ax.accentSolid, 12)}`,
                        transform: "translateY(-4px)",
                      },
                      "@media (prefers-reduced-motion: reduce)": {
                        transition: "none",
                        "&:hover": { transform: "none" },
                      },
                    }}
                  >
                    {/* Topo do Card com número de sequência e ícone */}
                    <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 2.5 }}>
                      <Typography
                        variant="h4"
                        component="span"
                        sx={{
                          fontSize: "1.75rem",
                          fontWeight: 800,
                          color: "primary.main",
                          letterSpacing: "-0.03em",
                          lineHeight: 1,
                          fontVariantNumeric: "tabular-nums",
                        }}
                      >
                        {STEP_NUMBERS[step.id] || "00"}
                      </Typography>

                      <Box
                        sx={{
                          width: 44,
                          height: 44,
                          borderRadius: 2,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          bgcolor: tint(ax.accentSolid, 8),
                          color: "primary.main",
                          transition: "transform 0.25s ease, background-color 0.25s ease",
                          "&:hover": {
                            transform: "scale(1.08)",
                            bgcolor: tint(ax.accentSolid, 14),
                          },
                        }}
                      >
                        {STEP_ICONS[step.id] || <ArrowForwardRoundedIcon aria-hidden="true" />}
                      </Box>
                    </Stack>

                    <Typography
                      variant="h3"
                      component="h3"
                      sx={{
                        fontSize: "1.2rem",
                        fontWeight: 700,
                        color: "text.primary",
                        mb: 1.5,
                        lineHeight: 1.3,
                        textWrap: "balance",
                      }}
                    >
                      {content.steps[step.id as TechnologyStepMessageId].title}
                    </Typography>

                    <Typography
                      variant="body2"
                      sx={{
                        color: "text.secondary",
                        lineHeight: 1.6,
                        flexGrow: 1,
                        textWrap: "pretty",
                      }}
                    >
                      {content.steps[step.id as TechnologyStepMessageId].description}
                    </Typography>
                  </Paper>
                </ScrollReveal>
              </Grid>
            ))}
          </Grid>
        </Box>
      </Container>
    </Box>
  );
};

export default HowItWorksSection;
