import React from "react";
import { Box, Container, Grid, Stack, Typography } from "@mui/material";
import { APPROVED_TEAM_MEMBERS } from "../features/quem-somos/team-members";
import { AboutHero } from "../features/quem-somos/AboutHero";
import { InstitutionalStory } from "../features/quem-somos/InstitutionalStory";
import { TeamMemberCard } from "../features/quem-somos/TeamMemberCard";
import { TeamFallback } from "../features/quem-somos/TeamFallback";
import { AboutCtas } from "../features/quem-somos/AboutCtas";

/**
 * QuemSomos
 * Página institucional oficial da Arqueatec conforme Spec 006.
 *
 * Apresenta a história, pesquisa própria, governança e compromisso sustentável,
 * integrando a seção de equipe com autorização estrita ou fallback neutro e seguro.
 *
 * Atende a AC-001 até AC-006.
 */
const QuemSomos: React.FC = () => {
  const teamMembers = APPROVED_TEAM_MEMBERS;

  return (
    <Box component="div" sx={{ width: "100%", overflowX: "hidden" }}>
      <AboutHero />

      {/* Narrativa Institucional & Pilares */}
      <InstitutionalStory />

      {/* Seção de Liderança e Equipe */}
      <Box
        component="section"
        aria-labelledby="team-section-heading"
        sx={{
          py: { xs: 8, md: 11 },
          bgcolor: "#f8fafc",
          borderBottom: "1px solid",
          borderColor: "divider",
        }}
      >
        <Container maxWidth="lg">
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
              Pessoas & Governança
            </Typography>

            <Typography
              variant="h2"
              id="team-section-heading"
              sx={{
                fontSize: { xs: "1.75rem", sm: "2.25rem", md: "2.5rem" },
                fontWeight: 700,
                color: "text.primary",
                letterSpacing: "-0.01em",
                lineHeight: 1.25,
                textWrap: "balance",
              }}
            >
              Liderança e Corpo Técnico
            </Typography>

            <Typography
              variant="body1"
              sx={{
                fontSize: { xs: "1rem", sm: "1.125rem" },
                color: "text.secondary",
                lineHeight: 1.6,
              }}
            >
              Conheça os profissionais e pesquisadores dedicados à formulação, validação
              técnica e expansão das soluções Arqueatec em território nacional.
            </Typography>
          </Stack>

          {/* Renderização Condicional: Integrantes autorizados ou Fallback seguro */}
          {teamMembers.length > 0 ? (
            <Grid container spacing={{ xs: 3, md: 3.5 }}>
              {teamMembers.map((member, idx) => (
                <Grid size={{ xs: 12, sm: 6, lg: 3 }} key={member.id}>
                  <TeamMemberCard member={member} index={idx} />
                </Grid>
              ))}
            </Grid>
          ) : (
            <TeamFallback />
          )}
        </Container>
      </Box>

      {/* Seção de CTAs Institucionais */}
      <AboutCtas />
    </Box>
  );
};

export default QuemSomos;
