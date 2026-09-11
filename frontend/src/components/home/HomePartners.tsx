import React from "react";
import { Box, Chip, Container, Grid, Paper, Stack, Typography, alpha } from "@mui/material";
import HubOutlinedIcon from "@mui/icons-material/HubOutlined";
import ShieldOutlinedIcon from "@mui/icons-material/ShieldOutlined";
import BiotechOutlinedIcon from "@mui/icons-material/BiotechOutlined";
import ForestOutlinedIcon from "@mui/icons-material/ForestOutlined";
import AgricultureOutlinedIcon from "@mui/icons-material/AgricultureOutlined";
import VerifiedUserOutlinedIcon from "@mui/icons-material/VerifiedUserOutlined";
import { HOME_APPROVED_CONTENT } from "../../features/home/home-content";
import { ScrollReveal } from "../common/ScrollReveal";

/**
 * 5 Pilares de Credibilidade e Segurança Técnica
 * Inspirado nas melhores práticas de interfaces de DeepTech e Validação Científica
 */
const TRUST_PILLARS = [
  {
    icon: <ShieldOutlinedIcon sx={{ fontSize: 24, color: "#059669" }} />,
    title: "Proteção Imediata",
    detail: "Barreira térmica ativa de alta performance",
  },
  {
    icon: <BiotechOutlinedIcon sx={{ fontSize: 24, color: "#059669" }} />,
    title: "Fórmula Segura",
    detail: "Livre de PFAS, halogênios e toxinas",
  },
  {
    icon: <ForestOutlinedIcon sx={{ fontSize: 24, color: "#059669" }} />,
    title: "Biodegradável",
    detail: "Preservação da fauna e mananciais hídricos",
  },
  {
    icon: <AgricultureOutlinedIcon sx={{ fontSize: 24, color: "#059669" }} />,
    title: "Fácil Aplicação",
    detail: "Compatível com aspersores e tratores",
  },
  {
    icon: <VerifiedUserOutlinedIcon sx={{ fontSize: 24, color: "#059669" }} />,
    title: "Certificado & Homologado",
    detail: "Norma ABNT NBR 17044 · Ensaios OECD",
  },
];

/**
 * HomePartnersHeader
 * Cabeçalho da seção revelado ao entrar no viewport.
 */
export const HomePartnersHeader: React.FC = () => {
  return (
    <ScrollReveal variant="fadeUp">
      <Stack
        spacing={2}
        alignItems="center"
        sx={{
          maxWidth: "840px",
          mx: "auto",
          textAlign: "center",
          mb: { xs: 4, md: 6 },
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <Chip
            icon={<HubOutlinedIcon aria-hidden="true" sx={{ fontSize: "1rem !important" }} />}
            label="Ecossistema & Confiança Institucional"
            size="small"
            sx={{
              bgcolor: alpha("#1976d2", 0.08),
              color: "primary.main",
              fontWeight: 700,
              fontSize: "0.75rem",
              borderRadius: 1.5,
            }}
          />
        </Box>

        <Typography
          id="partners-heading"
          variant="h2"
          component="h2"
          sx={{
            fontSize: { xs: "1.85rem", sm: "2.35rem", md: "2.75rem" },
            fontWeight: 800,
            color: "text.primary",
            letterSpacing: "-0.02em",
            lineHeight: 1.2,
            textWrap: "balance",
          }}
        >
          Parceiros & Ecossistema de Inovação
        </Typography>

        <Typography
          variant="body1"
          sx={{
            fontSize: { xs: "1rem", sm: "1.125rem" },
            color: "text.secondary",
            lineHeight: 1.65,
            textWrap: "pretty",
          }}
        >
          A Arqueatec constrói suas soluções em sinergia contínua com centros de excelência acadêmica,
          fundações públicas de fomento e redes de inovação de ponta no Brasil e no exterior.
        </Typography>
      </Stack>
    </ScrollReveal>
  );
};

/**
 * HomePartners
 * Seção focada no carrossel/ticker contínuo de alta visibilidade:
 * - 5 pilares superiores de validação
 * - Conteúdo rolável com logos aumentados exibindo exatamente 3 parceiros por vez no desktop
 * - Pausa suave no hover e suporte integral a acessibilidade
 */
export const HomePartners: React.FC = () => {
  const { partners } = HOME_APPROVED_CONTENT;

  return (
    <Box
      component="section"
      aria-labelledby="partners-heading"
      sx={{
        py: { xs: 8, sm: 10, md: 12 },
        bgcolor: "#f8fafc",
        borderBottom: "1px solid",
        borderColor: "#e2e8f0",
        position: "relative",
        overflow: "hidden",
        "@keyframes partnerTicker": {
          "0%": { transform: "translateX(0)" },
          "100%": { transform: "translateX(-50%)" },
        },
      }}
    >
      <Container maxWidth="lg">
        {/* 1. Cabeçalho Centralizado */}
        <HomePartnersHeader />

        {/* 2. Selos e Pilares de Validação Técnica */}
        <ScrollReveal variant="fadeUp" delay={0.1}>
          <Grid container spacing={{ xs: 2, sm: 2.5 }} sx={{ mb: { xs: 6, md: 8 } }}>
            {TRUST_PILLARS.map((pillar, idx) => (
              <Grid size={{ xs: 6, sm: 4, md: 2.4 }} key={idx}>
                <Paper
                  elevation={0}
                  sx={{
                    p: { xs: 2.25, sm: 2.5 },
                    height: "100%",
                    borderRadius: 3,
                    bgcolor: "#ffffff",
                    border: "1px solid",
                    borderColor: "#e2e8f0",
                    textAlign: "center",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "flex-start",
                    transition: "transform 0.25s ease, border-color 0.25s ease, box-shadow 0.25s ease",
                    "&:hover": {
                      transform: "translateY(-3px)",
                      borderColor: "#10b981",
                      boxShadow: "0 8px 24px rgba(16, 185, 129, 0.1)",
                    },
                    "@media (prefers-reduced-motion: reduce)": {
                      "&:hover": { transform: "none" },
                    },
                  }}
                >
                  <Box
                    sx={{
                      width: 48,
                      height: 48,
                      borderRadius: "50%",
                      bgcolor: alpha("#10b981", 0.1),
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      mb: 1.5,
                    }}
                  >
                    {pillar.icon}
                  </Box>
                  <Typography
                    variant="subtitle2"
                    sx={{
                      fontWeight: 800,
                      color: "#0f172a",
                      fontSize: "0.925rem",
                      lineHeight: 1.25,
                      textWrap: "balance",
                    }}
                  >
                    {pillar.title}
                  </Typography>
                  <Typography
                    variant="caption"
                    sx={{
                      color: "#64748b",
                      display: "block",
                      mt: 0.5,
                      fontSize: "0.775rem",
                      lineHeight: 1.35,
                      textWrap: "pretty",
                    }}
                  >
                    {pillar.detail}
                  </Typography>
                </Paper>
              </Grid>
            ))}
          </Grid>
        </ScrollReveal>

        {/* 3. Faixa Rolável Ampliada: Visualização de 3 Parceiros por Vez com Logos Grandes */}
        <ScrollReveal variant="fadeUp" delay={0.15}>
          <Box sx={{ mb: 2 }}>
            <Typography
              variant="overline"
              sx={{
                display: "block",
                textAlign: "center",
                color: "#64748b",
                fontWeight: 700,
                letterSpacing: "0.12em",
                mb: 2.5,
                fontSize: "0.78rem",
              }}
            >
              CHANCELAS INSTITUCIONAIS &amp; REDE DE INOVAÇÃO
            </Typography>

            <Paper
              elevation={0}
              sx={{
                borderRadius: 4,
                bgcolor: "#ffffff",
                border: "1px solid",
                borderColor: "#e2e8f0",
                py: { xs: 3, md: 4 },
                px: { xs: 1, md: 2 },
                overflow: "hidden",
                position: "relative",
                boxShadow: "0 10px 30px -10px rgba(0, 0, 0, 0.05)",
                maskImage:
                  "linear-gradient(to right, transparent 0%, black 4%, black 96%, transparent 100%)",
                WebkitMaskImage:
                  "linear-gradient(to right, transparent 0%, black 4%, black 96%, transparent 100%)",
                "&:hover .partner-ticker-track": {
                  animationPlayState: "paused",
                },
              }}
            >
              <Box
                className="partner-ticker-track"
                sx={{
                  display: "flex",
                  width: "max-content",
                  alignItems: "stretch",
                  animation: "partnerTicker 40s linear infinite",
                  "@media (prefers-reduced-motion: reduce)": {
                    animation: "none",
                    overflowX: "auto",
                    width: "100%",
                    justifyContent: "flex-start",
                  },
                }}
              >
                {[...partners, ...partners].map((item, idx) => (
                  <Box
                    key={`${item.id}-ticker-${idx}`}
                    sx={{
                      // Largura dimensionada para exibir exatamente 3 parceiros simultâneos no container desktop (1140px / 3 ≈ 380px)
                      width: { xs: "82vw", sm: "360px", md: "380px" },
                      px: { xs: 2.5, sm: 3.5, md: 4 },
                      py: 2,
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "center",
                      borderRight: "1px solid",
                      borderColor: "#f1f5f9",
                      flexShrink: 0,
                      cursor: "default",
                      transition: "transform 0.25s ease, background-color 0.25s ease",
                      "&:hover": {
                        transform: "translateY(-3px)",
                        bgcolor: alpha("#f8fafc", 0.6),
                      },
                    }}
                  >
                    {/* Tag de Categoria */}
                    <Chip
                      label={item.category || "Parceiro Oficial"}
                      size="small"
                      sx={{
                        fontSize: "0.72rem",
                        fontWeight: 700,
                        bgcolor: alpha("#0284c7", 0.07),
                        color: "#0369a1",
                        borderRadius: 1.5,
                        mb: 2,
                      }}
                    />

                    {/* Logo Ampliado e em Destaque */}
                    <Box
                      sx={{
                        height: { xs: 75, sm: 85, md: 95 },
                        width: "100%",
                        maxWidth: 270,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        mb: 2,
                        p: 1,
                      }}
                    >
                      {item.logo ? (
                        <Box
                          component="img"
                          src={item.logo}
                          alt={item.name}
                          loading="lazy"
                          sx={{
                            maxHeight: { xs: 70, sm: 80, md: 90 },
                            maxWidth: "92%",
                            objectFit: "contain",
                            display: "block",
                            filter: "drop-shadow(0 2px 4px rgba(0,0,0,0.06))",
                          }}
                        />
                      ) : (
                        <Typography
                          variant="h5"
                          sx={{ fontWeight: 900, color: "primary.main", textAlign: "center" }}
                        >
                          {item.name}
                        </Typography>
                      )}
                    </Box>

                    {/* Nome Institucional */}
                    <Typography
                      variant="h6"
                      component="h3"
                      sx={{
                        fontWeight: 800,
                        color: "#0f172a",
                        fontSize: "1.05rem",
                        textAlign: "center",
                        lineHeight: 1.3,
                        mb: 0.5,
                      }}
                    >
                      {item.name}
                    </Typography>

                    {/* Papel / Descrição */}
                    <Typography
                      variant="body2"
                      sx={{
                        color: "#64748b",
                        fontSize: "0.825rem",
                        textAlign: "center",
                        lineHeight: 1.4,
                        mb: 1.5,
                        maxWidth: "90%",
                      }}
                    >
                      {item.role}
                    </Typography>

                    {/* Destaque Técnico */}
                    {item.highlight && (
                      <Box
                        sx={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 0.75,
                          px: 1.5,
                          py: 0.5,
                          borderRadius: 1,
                          bgcolor: alpha("#10b981", 0.08),
                        }}
                      >
                        <Box sx={{ width: 5, height: 5, borderRadius: "50%", bgcolor: "#10b981" }} />
                        <Typography
                          variant="caption"
                          sx={{ color: "#047857", fontWeight: 600, fontSize: "0.75rem" }}
                        >
                          {item.highlight}
                        </Typography>
                      </Box>
                    )}
                  </Box>
                ))}
              </Box>
            </Paper>
          </Box>
        </ScrollReveal>
      </Container>
    </Box>
  );
};

export default HomePartners;
