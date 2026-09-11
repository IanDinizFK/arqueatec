import React from "react";
import { Box, Container, Grid, Paper, Stack, Typography, alpha } from "@mui/material";
import AgricultureOutlinedIcon from "@mui/icons-material/AgricultureOutlined";
import ParkOutlinedIcon from "@mui/icons-material/ParkOutlined";
import DomainOutlinedIcon from "@mui/icons-material/DomainOutlined";
import PlaceOutlinedIcon from "@mui/icons-material/PlaceOutlined";
import { TECHNOLOGY_CONTENT } from "./technology-content";

const APPLICATION_ICONS: Record<string, React.ReactElement> = {
  "protecao-lavouras": <AgricultureOutlinedIcon aria-hidden="true" sx={{ fontSize: 26 }} />,
  "fronteiras-florestais": <ParkOutlinedIcon aria-hidden="true" sx={{ fontSize: 26 }} />,
  "instalacoes-rurais": <DomainOutlinedIcon aria-hidden="true" sx={{ fontSize: 26 }} />,
};

const APPLICATION_TAGS: Record<string, string> = {
  "protecao-lavouras": "Agronegócio & Culturas",
  "fronteiras-florestais": "Silvicultura & Preservação",
  "instalacoes-rurais": "Infraestrutura Crítica",
};

/**
 * ApplicationsSection
 * Apresenta os cenários de aplicação do NoFire de forma clara e contextualizada.
 * Atende a AC-001 (distinção visual), AC-002 (cópia técnica aprovada) e AC-004 (semântica e navegabilidade).
 */
export const ApplicationsSection: React.FC = () => {
  const { applications } = TECHNOLOGY_CONTENT;

  return (
    <Box
      component="section"
      aria-labelledby="applications-heading"
      sx={{
        py: { xs: 8, md: 11 },
        bgcolor: "#0f172a", // Slate 900 escuro para forte contraste com a seção de benefícios
        color: "#ffffff",
        borderBottom: "1px solid",
        borderColor: alpha("#ffffff", 0.08),
      }}
    >
      <Container maxWidth="lg">
        {/* Cabeçalho do bloco */}
        <Stack spacing={2} sx={{ maxWidth: "760px", mb: { xs: 5, md: 7 } }}>
          <Typography
            variant="caption"
            component="span"
            sx={{
              fontWeight: 700,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              color: "#4ade80", // Green 400
            }}
          >
            Cenários em Campo
          </Typography>

          <Typography
            variant="h2"
            id="applications-heading"
            sx={{
              fontSize: { xs: "1.75rem", sm: "2.25rem", md: "2.5rem" },
              fontWeight: 700,
              color: "#ffffff",
              letterSpacing: "-0.01em",
              lineHeight: 1.25,
              textWrap: "balance",
            }}
          >
            Aplicações Estratégicas do NoFire
          </Typography>

          <Typography
            variant="body1"
            sx={{
              fontSize: { xs: "1rem", sm: "1.125rem" },
              color: "#94a3b8", // Slate 400
              lineHeight: 1.6,
              textWrap: "pretty",
            }}
          >
            Entenda onde a barreira protetora NoFire pode ser empregada para resguardar
            áreas de alto valor ecológico e econômico, prevenindo quebras de produção e riscos materiais.
          </Typography>
        </Stack>

        {/* Grade de Aplicações */}
        <Grid container spacing={{ xs: 3, md: 4 }}>
          {applications.map((item) => (
            <Grid size={{ xs: 12, md: 4 }} key={item.id}>
              <Paper
                elevation={0}
                sx={{
                  p: { xs: 3.5, sm: 4 },
                  height: "100%",
                  display: "flex",
                  flexDirection: "column",
                  borderRadius: 3,
                  bgcolor: alpha("#ffffff", 0.04),
                  border: "1px solid",
                  borderColor: alpha("#ffffff", 0.12),
                  color: "#ffffff",
                  transition: "border-color 0.2s ease, transform 0.2s ease",
                  "&:hover": {
                    borderColor: "#4ade80",
                    transform: "translateY(-3px)",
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
                      bgcolor: alpha("#4ade80", 0.12),
                      color: "#4ade80",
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
                      bgcolor: alpha("#ffffff", 0.08),
                      color: "#cbd5e1",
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
                    color: "#ffffff",
                    mb: 1.5,
                    lineHeight: 1.3,
                    textWrap: "balance",
                  }}
                >
                  {item.title}
                </Typography>

                <Typography
                  variant="body2"
                  sx={{
                    color: "#94a3b8", // Slate 400
                    lineHeight: 1.6,
                    mb: 3,
                    flexGrow: 1,
                    textWrap: "pretty",
                  }}
                >
                  {item.description}
                </Typography>

                {/* Destaque de contexto */}
                <Box
                  sx={{
                    p: 2,
                    borderRadius: 2,
                    bgcolor: alpha("#000000", 0.25),
                    border: "1px solid",
                    borderColor: alpha("#ffffff", 0.08),
                  }}
                >
                  <Typography
                    variant="caption"
                    sx={{
                      color: "#cbd5e1",
                      lineHeight: 1.5,
                      display: "block",
                      fontWeight: 500,
                      textWrap: "pretty",
                    }}
                  >
                    {item.technicalDetail}
                  </Typography>
                </Box>
              </Paper>
            </Grid>
          ))}
        </Grid>
      </Container>
    </Box>
  );
};

export default ApplicationsSection;
