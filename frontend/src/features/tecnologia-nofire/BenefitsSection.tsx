import React from "react";
import { Box, Container, Grid, Paper, Stack, Typography } from "@mui/material";
import ShieldOutlinedIcon from "@mui/icons-material/ShieldOutlined";
import YardRoundedIcon from "@mui/icons-material/YardRounded";
import LayersOutlinedIcon from "@mui/icons-material/LayersOutlined";
import { TECHNOLOGY_CONTENT } from "./technology-content";
import { ScrollReveal } from "../../components/common/ScrollReveal";
import { useI18n } from "../../i18n/useI18n";
import type { TechnologyBenefitMessageId } from "../../i18n/messages";
import { ax, tint } from "../../theme";

const BENEFIT_ICONS: Record<string, React.ReactElement> = {
  "inibicao-e-retardo": <ShieldOutlinedIcon aria-hidden="true" sx={{ fontSize: 28 }} />,
  "atoxico-biodegradavel": <YardRoundedIcon aria-hidden="true" sx={{ fontSize: 28 }} />,
  "aderencia-e-estabilidade": <LayersOutlinedIcon aria-hidden="true" sx={{ fontSize: 28 }} />,
};

/**
 * BenefitsSection
 * Apresenta os benefícios comprovados do NoFire categorizados tecnicamente.
 * Atende a AC-001 (distinção visual), AC-002 (cópia aprovada) e AC-004 (hierarquia de headings e navegação).
 */
export const BenefitsSection: React.FC = () => {
  const { benefits } = TECHNOLOGY_CONTENT;
  const { messages } = useI18n();
  const content = messages.technology.localized;

  return (
    <Box
      component="section"
      aria-labelledby="benefits-heading"
      sx={{
        py: { xs: 8, md: 11 },
        bgcolor: ax.surface,
        borderBottom: "1px solid",
        borderColor: "divider",
      }}
    >
      <Container maxWidth="lg">
        {/* Cabeçalho do bloco */}
        <ScrollReveal variant="fadeUp">
          <Stack spacing={2} sx={{ maxWidth: "760px", mb: { xs: 5, md: 7 } }}>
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
              {messages.content["technology.benefitsEyebrow"]}
            </Typography>

            <Typography
              variant="h2"
              id="benefits-heading"
              sx={{
                fontSize: { xs: "1.75rem", sm: "2.25rem", md: "2.5rem" },
                fontWeight: 700,
                color: "text.primary",
                letterSpacing: "-0.01em",
                lineHeight: 1.25,
                textWrap: "balance",
              }}
            >
              {messages.content["technology.benefitsTitle"]}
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
              {content.benefitsDescription}
            </Typography>
          </Stack>
        </ScrollReveal>

        {/* Grade de Benefícios */}
        <Grid container spacing={{ xs: 3, md: 4 }}>
          {benefits.map((item, index) => (
            <Grid size={{ xs: 12, md: 4 }} key={item.id}>
              <ScrollReveal variant="fadeUp" delay={index * 0.12} sx={{ height: "100%" }}>
                <Paper
                  elevation={0}
                  sx={{
                    p: { xs: 3.5, sm: 4 },
                    height: "100%",
                    display: "flex",
                    flexDirection: "column",
                    borderRadius: 3,
                    border: "1px solid",
                    borderColor: ax.border,
                    bgcolor: ax.bgAlt, // Slate 50
                    transition: "border-color 0.25s ease, box-shadow 0.25s ease, transform 0.25s ease",
                    "&:hover": {
                      borderColor: "primary.main",
                      boxShadow: `0 14px 30px -5px ${tint(ax.accentSolid, 12)}`,
                      transform: "translateY(-4px)",
                    },
                    "@media (prefers-reduced-motion: reduce)": {
                      transition: "none",
                      "&:hover": { transform: "none" },
                    },
                  }}
                >
                  <Box
                    sx={{
                      width: 52,
                      height: 52,
                      borderRadius: 2.5,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      bgcolor: tint(ax.accentSolid, 10),
                      color: "primary.main",
                      mb: 3,
                      transition: "transform 0.25s ease",
                      "&:hover": { transform: "scale(1.08)" },
                    }}
                  >
                    {BENEFIT_ICONS[item.id] || <ShieldOutlinedIcon aria-hidden="true" />}
                  </Box>

                  <Typography
                    variant="h3"
                    component="h3"
                    sx={{
                      fontSize: "1.25rem",
                      fontWeight: 700,
                      color: "text.primary",
                      mb: 1.5,
                      lineHeight: 1.3,
                      textWrap: "balance",
                    }}
                  >
                    {content.benefits[item.id as TechnologyBenefitMessageId].title}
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
                    {content.benefits[item.id as TechnologyBenefitMessageId].description}
                  </Typography>
                </Paper>
              </ScrollReveal>
            </Grid>
          ))}
        </Grid>
      </Container>
    </Box>
  );
};

export default BenefitsSection;
