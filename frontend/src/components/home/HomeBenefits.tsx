import React from "react";
import { Box, Chip, Container, Grid, Paper, Stack, Typography, alpha } from "@mui/material";
import GrassOutlinedIcon from "@mui/icons-material/GrassOutlined";
import AccessTimeOutlinedIcon from "@mui/icons-material/AccessTimeOutlined";
import WaterDropOutlinedIcon from "@mui/icons-material/WaterDropOutlined";
import AgricultureOutlinedIcon from "@mui/icons-material/AgricultureOutlined";
import WhatshotOutlinedIcon from "@mui/icons-material/WhatshotOutlined";
import ScienceOutlinedIcon from "@mui/icons-material/ScienceOutlined";
import GroupsOutlinedIcon from "@mui/icons-material/GroupsOutlined";
import type { BenefitItem } from "../../features/home/home-content";
import { HOME_APPROVED_CONTENT } from "../../features/home/home-content";
import { ScrollReveal } from "../common/ScrollReveal";

const BENEFIT_ICONS: Record<string, React.ReactNode> = {
  "ben-biodegradavel": <GrassOutlinedIcon aria-hidden="true" sx={{ fontSize: 24, color: "#059669" }} />,
  "ben-barreira": <AccessTimeOutlinedIcon aria-hidden="true" sx={{ fontSize: 24, color: "#1976d2" }} />,
  "ben-agua": <WaterDropOutlinedIcon aria-hidden="true" sx={{ fontSize: 24, color: "#0284c7" }} />,
  "ben-maquinario": <AgricultureOutlinedIcon aria-hidden="true" sx={{ fontSize: 24, color: "#d97706" }} />,
  "ben-classe-a": <WhatshotOutlinedIcon aria-hidden="true" sx={{ fontSize: 24, color: "#dc2626" }} />,
  "ben-tropa": <GroupsOutlinedIcon aria-hidden="true" sx={{ fontSize: 24, color: "#7c3aed" }} />,
  "ben-pesquisa": <ScienceOutlinedIcon aria-hidden="true" sx={{ fontSize: 24, color: "#7c3aed" }} />,
};

/**
 * HomeBenefitsHeader
 * Cabeçalho da seção revelado individualmente ao entrar no viewport.
 */
export const HomeBenefitsHeader: React.FC = () => {
  return (
    <ScrollReveal variant="fadeUp">
      <Stack
        spacing={2}
        sx={{
          maxWidth: "760px",
          mb: { xs: 5, md: 7 },
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <Chip
            label="Vantagens Operacionais & Sustentáveis"
            size="small"
            sx={{
              bgcolor: alpha("#059669", 0.08),
              color: "#059669",
              fontWeight: 700,
              fontSize: "0.75rem",
              borderRadius: 1.5,
            }}
          />
        </Box>

        <Typography
          id="benefits-heading"
          variant="h2"
          component="h2"
          sx={{
            fontSize: { xs: "1.75rem", sm: "2.25rem", md: "2.75rem" },
            fontWeight: 800,
            color: "text.primary",
            letterSpacing: "-0.02em",
            lineHeight: 1.2,
            textWrap: "balance",
          }}
        >
          Benefícios da Tecnologia NoFire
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
          Aliando nanotecnologia profunda e consciência ambiental, o NoFire entrega proteção
          retardante com segurança total para lavouras, ecossistemas e operações agrícolas.
        </Typography>
      </Stack>
    </ScrollReveal>
  );
};

interface HomeBenefitCardProps {
  item: BenefitItem;
  index: number;
}

/**
 * HomeBenefitCard
 * Card individual de benefício que monitora seu próprio scroll reveal.
 * Dispara apenas quando o usuário rola até a sua respectiva linha.
 */
export const HomeBenefitCard: React.FC<HomeBenefitCardProps> = ({ item, index }) => {
  const colIndex = index % 3;
  const variant = colIndex === 0 ? "slideLeft" : colIndex === 2 ? "slideRight" : "fadeUp";

  return (
    <ScrollReveal
      variant={variant}
      delay={(index % 3) * 0.08}
      duration={0.65}
      threshold={0.1}
      sx={{ height: "100%" }}
    >
      <Paper
        elevation={0}
        sx={{
          p: { xs: 3, sm: 3.5 },
          height: "100%",
          borderRadius: 3,
          border: "1px solid",
          borderColor: "#e2e8f0",
          bgcolor: "#ffffff",
          display: "flex",
          flexDirection: "column",
          transition: "border-color 0.25s ease, box-shadow 0.25s ease, transform 0.25s ease",
          "&:hover": {
            borderColor: "primary.light",
            boxShadow: "0 14px 32px rgba(0, 0, 0, 0.07)",
            transform: "translateY(-5px)",
            "& .benefit-icon-box": {
              transform: "scale(1.08)",
              bgcolor: alpha("#1976d2", 0.1),
            },
          },
          "@media (prefers-reduced-motion: reduce)": {
            "&:hover": {
              transform: "none",
            },
          },
        }}
      >
        {/* Ícone com micro-animação */}
        <Box
          className="benefit-icon-box"
          sx={{
            width: 48,
            height: 48,
            borderRadius: 2,
            bgcolor: "#f1f5f9",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            mb: 2.5,
            transition: "transform 0.25s ease, background-color 0.25s ease",
            "@media (prefers-reduced-motion: reduce)": {
              transition: "none",
            },
          }}
        >
          {BENEFIT_ICONS[item.id] || (
            <GrassOutlinedIcon aria-hidden="true" sx={{ fontSize: 24, color: "primary.main" }} />
          )}
        </Box>

        {/* Título */}
        <Typography
          variant="h3"
          component="h3"
          sx={{
            fontSize: "1.2rem",
            fontWeight: 700,
            color: "text.primary",
            mb: 1,
            lineHeight: 1.3,
            textWrap: "balance",
          }}
        >
          {item.title}
        </Typography>

        {/* Descrição */}
        <Typography
          variant="body2"
          sx={{
            color: "text.secondary",
            lineHeight: 1.6,
            mb: 2.5,
            flexGrow: 1,
            textWrap: "pretty",
          }}
        >
          {item.description}
        </Typography>

        {/* Tag de destaque do benefício */}
        <Box sx={{ pt: 1.5, borderTop: "1px solid", borderColor: "#f1f5f9" }}>
          <Typography
            variant="caption"
            sx={{
              color: "primary.dark",
              fontWeight: 600,
              display: "block",
              fontSize: "0.8125rem",
            }}
          >
            {item.highlight}
          </Typography>
        </Box>
      </Paper>
    </ScrollReveal>
  );
};

/**
 * HomeBenefits
 * Seção de benefícios modularizada com revelação progressiva no scroll.
 */
export const HomeBenefits: React.FC = () => {
  const { benefits } = HOME_APPROVED_CONTENT;

  return (
    <Box
      component="section"
      aria-labelledby="benefits-heading"
      sx={{
        py: { xs: 8, sm: 10, md: 12 },
        bgcolor: "#f8fafc",
        borderBottom: "1px solid",
        borderColor: "#e2e8f0",
      }}
    >
      <Container maxWidth="lg">
        <HomeBenefitsHeader />

        {/* Grade de 6 Benefícios com revelação individual por item */}
        <Grid container spacing={{ xs: 3, md: 3.5 }}>
          {benefits.map((item, idx) => (
            <Grid size={{ xs: 12, sm: 6, md: 4 }} key={item.id}>
              <HomeBenefitCard item={item} index={idx} />
            </Grid>
          ))}
        </Grid>
      </Container>
    </Box>
  );
};

export default HomeBenefits;
