import React from "react";
import { Box, Container, Grid, Paper, Stack, Typography } from "@mui/material";
import AutoStoriesOutlinedIcon from "@mui/icons-material/AutoStoriesOutlined";
import ScienceOutlinedIcon from "@mui/icons-material/ScienceOutlined";
import ForestOutlinedIcon from "@mui/icons-material/ForestOutlined";
import ShieldOutlinedIcon from "@mui/icons-material/ShieldOutlined";
import WorkspacePremiumOutlinedIcon from "@mui/icons-material/WorkspacePremiumOutlined";
import { ABOUT_CONTENT } from "./about-content";
import { ScrollReveal } from "../../components/common/ScrollReveal";
import { useI18n } from "../../i18n/useI18n";
import type { AboutPillarMessageId, AboutStoryMessageId } from "../../i18n/messages";
import { ax, tint } from "../../theme";

const STORY_ICONS: Record<string, React.ReactElement> = {
  "origem-e-missao": <AutoStoriesOutlinedIcon aria-hidden="true" sx={{ fontSize: 26 }} />,
  "pesquisa-e-inovacao": <ScienceOutlinedIcon aria-hidden="true" sx={{ fontSize: 26 }} />,
  "sustentabilidade-ativa": <ForestOutlinedIcon aria-hidden="true" sx={{ fontSize: 26 }} />,
};

const PILLAR_ICONS: Record<string, React.ReactElement> = {
  "pilar-ciencia": <ScienceOutlinedIcon aria-hidden="true" sx={{ fontSize: 22 }} />,
  "pilar-impacto": <ShieldOutlinedIcon aria-hidden="true" sx={{ fontSize: 22 }} />,
  "pilar-governanca": <WorkspacePremiumOutlinedIcon aria-hidden="true" sx={{ fontSize: 22 }} />,
};

/**
 * InstitutionalStory
 * Apresenta a história, pesquisa e compromisso ambiental da Arqueatec.
 * Atende a AC-001 (narrativa institucional aprovada) e AC-004 (semântica e headings).
 */
export const InstitutionalStory: React.FC = () => {
  const { storyBlocks, pillars } = ABOUT_CONTENT;
  const { messages } = useI18n();

  return (
    <Box
      component="section"
      aria-labelledby="institutional-story-heading"
      sx={{
        py: { xs: 8, md: 12 },
        bgcolor: ax.surface,
        borderBottom: "1px solid",
        borderColor: "divider",
      }}
    >
      <Container maxWidth="lg">
        {/* Cabeçalho da Narrativa com ScrollReveal */}
        <ScrollReveal variant="fadeUp">
          <Stack spacing={2} sx={{ maxWidth: "780px", mb: { xs: 6, md: 9 } }}>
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
              {messages.content["about.storyEyebrow"]}
            </Typography>

            <Typography
              variant="h2"
              id="institutional-story-heading"
              sx={{
                fontSize: { xs: "1.75rem", sm: "2.25rem", md: "2.5rem" },
                fontWeight: 700,
                color: "text.primary",
                letterSpacing: "-0.01em",
                lineHeight: 1.25,
                textWrap: "balance",
              }}
            >
              {messages.content["about.storyTitle"]}
            </Typography>

            <Typography
              variant="body1"
              sx={{
                fontSize: { xs: "1rem", sm: "1.125rem" },
                color: "text.secondary",
                lineHeight: 1.6,
              }}
            >
              {messages.content["about.storyDescription"]}
            </Typography>
          </Stack>
        </ScrollReveal>

        {/* Blocos Narrativos com ScrollReveal escalonado */}
        <Grid container spacing={{ xs: 3, md: 4 }} sx={{ mb: { xs: 8, md: 10 } }}>
          {storyBlocks.map((block, index) => (
            <Grid size={{ xs: 12, md: 4 }} key={block.id}>
              <ScrollReveal variant="fadeUp" delay={index * 0.12} sx={{ height: "100%" }}>
                <Paper
                  elevation={0}
                  sx={{
                    p: { xs: 3.5, sm: 4 },
                    height: "100%",
                    display: "flex",
                    flexDirection: "column",
                    borderRadius: 3,
                    bgcolor: ax.bgAlt,
                    border: "1px solid",
                    borderColor: ax.border,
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
                  <Box
                    sx={{
                      width: 50,
                      height: 50,
                      borderRadius: 2,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      bgcolor: tint(ax.accentSolid, 8),
                      color: "primary.main",
                      mb: 3,
                    }}
                  >
                    {STORY_ICONS[block.id] || <AutoStoriesOutlinedIcon aria-hidden="true" />}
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
                    {messages.about.localized.storyBlocks[block.id as AboutStoryMessageId].title}
                  </Typography>

                  <Typography
                    variant="body2"
                    sx={{
                      color: "text.secondary",
                      lineHeight: 1.6,
                      mb: 3,
                      flexGrow: 1,
                    }}
                  >
                    {messages.about.localized.storyBlocks[block.id as AboutStoryMessageId].description}
                  </Typography>

                  {block.highlight && (
                    <Box
                      sx={{
                        p: 2,
                        borderRadius: 2,
                        bgcolor: ax.surface,
                        border: "1px solid",
                        borderColor: ax.border,
                      }}
                    >
                      <Typography
                        variant="caption"
                        sx={{
                          color: ax.textMuted,
                          fontWeight: 600,
                          lineHeight: 1.5,
                          display: "block",
                        }}
                      >
                        {block.highlight}
                      </Typography>
                    </Box>
                  )}
                </Paper>
              </ScrollReveal>
            </Grid>
          ))}
        </Grid>

        {/* Pilares Institucionais */}
        <Box
          sx={{
            p: { xs: 4, sm: 5, md: 6 },
            borderRadius: 4,
            bgcolor: ax.inverseBg, // Slate 900
            color: ax.inverseText,
          }}
        >
          <ScrollReveal variant="fadeUp">
            <Typography
              variant="caption"
              component="span"
              sx={{
                fontWeight: 700,
                letterSpacing: "0.08em",
                textTransform: "uppercase",
                color: ax.inverseAccent,
                display: "block",
                mb: 1.5,
              }}
            >
              {messages.content["about.pillarsEyebrow"]}
            </Typography>

            <Typography
              variant="h3"
              component="h3"
              sx={{
                fontSize: { xs: "1.5rem", sm: "1.85rem" },
                fontWeight: 700,
                color: ax.inverseText,
                mb: 4,
                lineHeight: 1.3,
                textWrap: "balance",
              }}
            >
              {messages.content["about.pillarsTitle"]}
            </Typography>
          </ScrollReveal>

          <Grid container spacing={{ xs: 3, md: 4 }}>
            {pillars.map((pillar, index) => (
              <Grid size={{ xs: 12, md: 4 }} key={pillar.id}>
                <ScrollReveal variant="fadeUp" delay={index * 0.12} sx={{ height: "100%" }}>
                  <Paper
                    elevation={0}
                    sx={{
                      p: 3,
                      height: "100%",
                      borderRadius: 2.5,
                      bgcolor: tint(ax.inverseText, 5),
                      border: "1px solid",
                      borderColor: ax.inverseBorder,
                      color: ax.inverseText,
                      transition: "border-color 0.25s ease, box-shadow 0.25s ease, transform 0.25s ease",
                      "&:hover": {
                        borderColor: tint(ax.inverseAccent, 40),
                        boxShadow: `0 12px 28px ${ax.shadow}`,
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
                        width: 40,
                        height: 40,
                        borderRadius: 1.5,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        bgcolor: tint(ax.inverseAccent, 15),
                        color: ax.inverseAccent,
                        mb: 2,
                      }}
                    >
                      {PILLAR_ICONS[pillar.id] || <ShieldOutlinedIcon aria-hidden="true" />}
                    </Box>

                    <Typography
                      variant="subtitle1"
                      component="h4"
                      sx={{
                        fontWeight: 700,
                        color: ax.inverseText,
                        mb: 1,
                        lineHeight: 1.3,
                      }}
                    >
                      {messages.about.localized.pillars[pillar.id as AboutPillarMessageId].title}
                    </Typography>

                    <Typography
                      variant="body2"
                      sx={{
                        color: ax.inverseMuted,
                        lineHeight: 1.6,
                      }}
                    >
                      {messages.about.localized.pillars[pillar.id as AboutPillarMessageId].description}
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

export default InstitutionalStory;
