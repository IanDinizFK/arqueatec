import React from "react";
import { Box, Container, Grid, Paper, Stack, Typography } from "@mui/material";
import AgricultureOutlinedIcon from "@mui/icons-material/AgricultureOutlined";
import ParkOutlinedIcon from "@mui/icons-material/ParkOutlined";
import DomainOutlinedIcon from "@mui/icons-material/DomainOutlined";
import PlaceOutlinedIcon from "@mui/icons-material/PlaceOutlined";
import { TECHNOLOGY_CONTENT } from "./technology-content";
import { ScrollReveal } from "../../components/common/ScrollReveal";
import { useI18n } from "../../i18n/useI18n";
import type { TechnologyApplicationMessageId } from "../../i18n/messages";
import { ax, tint } from "../../theme";

const APPLICATION_ICONS: Record<string, React.ReactElement> = {
  "protecao-lavouras": <AgricultureOutlinedIcon aria-hidden="true" sx={{ fontSize: 26 }} />,
  "fronteiras-florestais": <ParkOutlinedIcon aria-hidden="true" sx={{ fontSize: 26 }} />,
  "instalacoes-rurais": <DomainOutlinedIcon aria-hidden="true" sx={{ fontSize: 26 }} />,
};

const APPLICATION_TAGS: Record<string, string> = {
  "protecao-lavouras": "Agronegócio & Culturas",
  "fronteiras-florestais": "Reservas florestais",
  "instalacoes-rurais": "Infraestrutura Crítica",
};

/**
 * ApplicationsSection
 * Apresenta os cenários de aplicação do NoFire de forma clara e contextualizada.
 * Atende a AC-001 (distinção visual), AC-002 (cópia técnica aprovada) e AC-004 (semântica e navegabilidade).
 */
export const ApplicationsSection: React.FC = () => {
  const { applications } = TECHNOLOGY_CONTENT;
  const { messages } = useI18n();
  const content = messages.technology.localized;

  return (
    <Box
      component="section"
      aria-labelledby="applications-heading"
      sx={{
        py: { xs: 8, md: 11 },
        bgcolor: ax.surface, // Slate 900 escuro para forte contraste com a seção de benefícios
        color: ax.text,
        borderBottom: "1px solid",
        borderColor: ax.border,
      }}
    >
      <Container maxWidth="lg">
        {/* Cabeçalho do bloco com ScrollReveal */}
        <ScrollReveal variant="fadeUp">
          <Stack spacing={2} sx={{ maxWidth: "760px", mb: { xs: 5, md: 7 } }}>
            <Typography
              variant="caption"
              component="span"
              sx={{
                fontWeight: 700,
                letterSpacing: "0.08em",
                textTransform: "uppercase",
                color: ax.limeText, // Green 400
              }}
            >
              {messages.content["technology.applicationsEyebrow"]}
            </Typography>

            <Typography
              variant="h2"
              id="applications-heading"
              sx={{
                fontSize: { xs: "1.75rem", sm: "2.25rem", md: "2.5rem" },
                fontWeight: 700,
                color: ax.text,
                letterSpacing: "-0.01em",
                lineHeight: 1.25,
                textWrap: "balance",
              }}
            >
              {messages.content["technology.applicationsTitle"]}
            </Typography>

            <Typography
              variant="body1"
              sx={{
                fontSize: { xs: "1rem", sm: "1.125rem" },
                color: ax.textSubtle, // Slate 400
                lineHeight: 1.6,
                textWrap: "pretty",
              }}
            >
              {content.applicationsDescription}
            </Typography>
          </Stack>
        </ScrollReveal>

        {/* Grade de Aplicações com ScrollReveal escalonado */}
        <Grid container spacing={{ xs: 3, md: 4 }}>
          {applications.map((item, index) => (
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
                    bgcolor: tint(ax.text, 4),
                    border: "1px solid",
                    borderColor: ax.border,
                    color: ax.text,
                    transition: "border-color 0.25s ease, transform 0.25s ease, box-shadow 0.25s ease",
                    "&:hover": {
                      borderColor: ax.limeSolid,
                      transform: "translateY(-4px)",
                      boxShadow: `0 14px 30px ${ax.shadow}`,
                    },
                    "@media (prefers-reduced-motion: reduce)": {
                      transition: "none",
                      "&:hover": {
                        transform: "none",
                      },
                    },
                  }}
                >
                  <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 2.5 }}>
                    <Box
                      sx={{
                        width: 48,
                        height: 48,
                        borderRadius: 2,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        bgcolor: tint(ax.limeSolid, 12),
                        color: ax.limeText,
                        transition: "transform 0.25s ease",
                        "&:hover": { transform: "scale(1.08)" },
                      }}
                    >
                      {APPLICATION_ICONS[item.id] || <PlaceOutlinedIcon aria-hidden="true" />}
                    </Box>

                    <Typography
                      variant="caption"
                      sx={{
                        px: 1.5,
                        py: 0.5,
                        borderRadius: 1,
                        bgcolor: tint(ax.text, 8),
                        color: ax.textMuted,
                        fontWeight: 600,
                        fontSize: "0.75rem",
                      }}
                    >
                      {APPLICATION_TAGS[item.id] || "Campo"}
                    </Typography>
                  </Stack>

                  <Typography
                    variant="h3"
                    component="h3"
                    sx={{
                      fontSize: "1.25rem",
                      fontWeight: 700,
                      color: ax.text,
                      mb: 1.5,
                      lineHeight: 1.3,
                      textWrap: "balance",
                    }}
                  >
                    {content.applications[item.id as TechnologyApplicationMessageId].title}
                  </Typography>

                  <Typography
                    variant="body2"
                    sx={{
                      color: ax.textSubtle, // Slate 400
                      lineHeight: 1.6,
                      flexGrow: 1,
                      textWrap: "pretty",
                    }}
                  >
                    {content.applications[item.id as TechnologyApplicationMessageId].description}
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

export default ApplicationsSection;
