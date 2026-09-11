import React from "react";
import { Box, Container, Grid, Paper, Stack, Typography, alpha } from "@mui/material";
import AutoStoriesOutlinedIcon from "@mui/icons-material/AutoStoriesOutlined";
import ScienceOutlinedIcon from "@mui/icons-material/ScienceOutlined";
import ForestOutlinedIcon from "@mui/icons-material/ForestOutlined";
import ShieldOutlinedIcon from "@mui/icons-material/ShieldOutlined";
import WorkspacePremiumOutlinedIcon from "@mui/icons-material/WorkspacePremiumOutlined";
import { ABOUT_CONTENT } from "./about-content";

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

  return (
    <Box
      component="section"
      aria-labelledby="institutional-story-heading"
      sx={{
        py: { xs: 8, md: 12 },
        bgcolor: "#ffffff",
        borderBottom: "1px solid",
        borderColor: "divider",
      }}
    >
      <Container maxWidth="lg">
        {/* Cabeçalho da Narrativa */}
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
            Fundamentos & Propósito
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
            Nossa Trajetória e Compromisso
          </Typography>

          <Typography
            variant="body1"
            sx={{
              fontSize: { xs: "1rem", sm: "1.125rem" },
              color: "text.secondary",
              lineHeight: 1.6,
            }}
          >
            Unimos química molecular, ecologia e engenharia de aplicação para entregar barreiras ativas
            que preservam vidas, biomas e a produtividade das lavouras em períodos críticos de seca.
          </Typography>
        </Stack>

        {/* Blocos Narrativos */}
        <Grid container spacing={{ xs: 3, md: 4 }} sx={{ mb: { xs: 8, md: 10 } }}>
          {storyBlocks.map((block) => (
            <Grid size={{ xs: 12, md: 4 }} key={block.id}>
              <Paper
                elevation={0}
                sx={{
                  p: { xs: 3.5, sm: 4 },
                  height: "100%",
                  display: "flex",
                  flexDirection: "column",
                  borderRadius: 3,
                  bgcolor: "#f8fafc",
                  border: "1px solid",
                  borderColor: "#e2e8f0",
                  transition: "border-color 0.2s ease, box-shadow 0.2s ease",
                  "&:hover": {
                    borderColor: "primary.light",
                    boxShadow: "0 10px 25px -5px rgba(0, 0, 0, 0.05)",
                  },
                  "@media (prefers-reduced-motion: reduce)": {
                    transition: "none",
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
                    bgcolor: "rgba(25, 118, 210, 0.08)",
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
                  {block.title}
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
                  {block.content}
                </Typography>

                {block.highlight && (
                  <Box
                    sx={{
                      p: 2,
                      borderRadius: 2,
                      bgcolor: "#ffffff",
                      border: "1px solid",
                      borderColor: "#e2e8f0",
                    }}
                  >
                    <Typography
                      variant="caption"
                      sx={{
                        color: "#334155",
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
            </Grid>
          ))}
        </Grid>

        {/* Pilares Institucionais */}
        <Box
          sx={{
            p: { xs: 4, sm: 5, md: 6 },
            borderRadius: 4,
            bgcolor: "#0f172a", // Slate 900
            color: "#ffffff",
          }}
        >
          <Typography
            variant="caption"
            component="span"
            sx={{
              fontWeight: 700,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              color: "#38bdf8",
              display: "block",
              mb: 1.5,
            }}
          >
            Diretrizes Operacionais
          </Typography>

          <Typography
            variant="h3"
            component="h3"
            sx={{
              fontSize: { xs: "1.5rem", sm: "1.85rem" },
              fontWeight: 700,
              color: "#ffffff",
              mb: 4,
              lineHeight: 1.3,
              textWrap: "balance",
            }}
          >
            Pilares da Atuação Arqueatec
          </Typography>

          <Grid container spacing={{ xs: 3, md: 4 }}>
            {pillars.map((pillar) => (
              <Grid size={{ xs: 12, md: 4 }} key={pillar.id}>
                <Paper
                  elevation={0}
                  sx={{
                    p: 3,
                    height: "100%",
                    borderRadius: 2.5,
                    bgcolor: alpha("#ffffff", 0.05),
                    border: "1px solid",
                    borderColor: alpha("#ffffff", 0.1),
                    color: "#ffffff",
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
                      bgcolor: alpha("#38bdf8", 0.15),
                      color: "#38bdf8",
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
                      color: "#ffffff",
                      mb: 1,
                      lineHeight: 1.3,
                    }}
                  >
                    {pillar.title}
                  </Typography>

                  <Typography
                    variant="body2"
                    sx={{
                      color: "#94a3b8",
                      lineHeight: 1.6,
                    }}
                  >
                    {pillar.description}
                  </Typography>
                </Paper>
              </Grid>
            ))}
          </Grid>
        </Box>
      </Container>
    </Box>
  );
};

export default InstitutionalStory;
