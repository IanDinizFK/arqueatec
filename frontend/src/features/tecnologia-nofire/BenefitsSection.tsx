import React from "react";
import { Box, Container, Grid, Paper, Stack, Typography } from "@mui/material";
import ShieldOutlinedIcon from "@mui/icons-material/ShieldOutlined";
import YardRoundedIcon from "@mui/icons-material/YardRounded";
import LayersOutlinedIcon from "@mui/icons-material/LayersOutlined";
import CheckCircleOutlineRoundedIcon from "@mui/icons-material/CheckCircleOutlineRounded";
import { TECHNOLOGY_CONTENT } from "./technology-content";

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

  return (
    <Box
      component="section"
      aria-labelledby="benefits-heading"
      sx={{
        py: { xs: 8, md: 11 },
        bgcolor: "#ffffff",
        borderBottom: "1px solid",
        borderColor: "divider",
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
              color: "primary.main",
            }}
          >
            Vantagens Comprovadas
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
            Benefícios Tecnológicos e Operacionais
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
            A formulação NoFire alia nanotecnologia ativa e responsabilidade ambiental,
            proporcionando controle efetivo do fogo sem degradação do bioma ou corrosão do maquinário.
          </Typography>
        </Stack>

        {/* Grade de Benefícios */}
        <Grid container spacing={{ xs: 3, md: 4 }}>
          {benefits.map((item) => (
            <Grid size={{ xs: 12, md: 4 }} key={item.id}>
              <Paper
                elevation={0}
                sx={{
                  p: { xs: 3.5, sm: 4 },
                  height: "100%",
                  display: "flex",
                  flexDirection: "column",
                  borderRadius: 3,
                  border: "1px solid",
                  borderColor: "#e2e8f0",
                  bgcolor: "#f8fafc", // Slate 50
                  transition: "border-color 0.2s ease, box-shadow 0.2s ease",
                  "&:hover": {
                    borderColor: "primary.main",
                    boxShadow: "0 10px 25px -5px rgba(25, 118, 210, 0.08)",
                  },
                  "@media (prefers-reduced-motion: reduce)": {
                    transition: "none",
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
                    bgcolor: "rgba(25, 118, 210, 0.1)",
                    color: "primary.main",
                    mb: 3,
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
                  {item.title}
                </Typography>

                <Typography
                  variant="body2"
                  sx={{
                    color: "text.secondary",
                    lineHeight: 1.6,
                    mb: 3,
                    flexGrow: 1,
                    textWrap: "pretty",
                  }}
                >
                  {item.description}
                </Typography>

                {/* Micro-callout técnico */}
                <Box
                  sx={{
                    p: 2,
                    borderRadius: 2,
                    bgcolor: "#ffffff",
                    border: "1px solid",
                    borderColor: "#e2e8f0",
                    display: "flex",
                    alignItems: "flex-start",
                    gap: 1.5,
                  }}
                >
                  <CheckCircleOutlineRoundedIcon
                    aria-hidden="true"
                    sx={{ fontSize: 18, color: "success.main", mt: 0.25, flexShrink: 0 }}
                  />
                  <Typography
                    variant="caption"
                    sx={{
                      color: "#334155", // Slate 700
                      lineHeight: 1.5,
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

export default BenefitsSection;
