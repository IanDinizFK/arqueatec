import React from "react";
import { Link as RouterLink } from "react-router-dom";
import {
  Box,
  Button,
  Chip,
  Container,
  Grid,
  Paper,
  Stack,
  Typography,
  alpha,
} from "@mui/material";
import ContactMailIcon from "@mui/icons-material/ContactMail";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import ScienceOutlinedIcon from "@mui/icons-material/ScienceOutlined";
import AssessmentOutlinedIcon from "@mui/icons-material/AssessmentOutlined";
import { CONTACT_CHANNELS } from "../features/contato/contact-channels";
import ContactForm from "../features/contato/ContactForm";
import ContactChannelCard from "../features/contato/ContactChannelCard";
import PrivacyNoticeCard from "../features/contato/PrivacyNoticeCard";
import FoundersBridgeCard from "../features/contato/FoundersBridgeCard";
import ContactProtocolSteps from "../features/contato/ContactProtocolSteps";

export const FaleComArqueatec: React.FC = () => {
  return (
    <Box component="main" sx={{ width: "100%", overflowX: "hidden" }}>
      {/* Bloco de Cabeçalho Institucional Oficial (Padrão Arqueatec Deep Navy) */}
      <Box
        component="section"
        aria-labelledby="contact-intro-heading"
        sx={{
          bgcolor: "#0a192f", // Deep Navy institucional idêntico a QuemSomos e TecnologiaNoFire
          color: "#ffffff",
          pt: { xs: 8, sm: 10, md: 11 },
          pb: { xs: 7, sm: 9, md: 10 },
          borderBottom: "1px solid",
          borderColor: alpha("#ffffff", 0.08),
          position: "relative",
          overflow: "hidden",
        }}
      >
        <Box
          aria-hidden="true"
          sx={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            opacity: 0.12,
            background:
              "radial-gradient(ellipse 60% 50% at 50% -10%, #1976d2 0%, transparent 70%)",
            pointerEvents: "none",
          }}
        />

        <Container maxWidth="lg" sx={{ position: "relative", zIndex: 1 }}>
          <Stack spacing={2.5} sx={{ maxWidth: "860px" }} alignItems="flex-start">
            <Chip
              icon={<ContactMailIcon sx={{ fontSize: "1rem !important", color: "#38bdf8" }} />}
              label="Canais Oficiais de Contato & Atendimento"
              size="small"
              sx={{
                bgcolor: alpha("#ffffff", 0.08),
                color: "#38bdf8",
                border: "1px solid",
                borderColor: alpha("#38bdf8", 0.3),
                fontWeight: 600,
                fontSize: "0.8125rem",
              }}
            />

            <Typography
              variant="caption"
              component="span"
              sx={{
                fontWeight: 700,
                letterSpacing: "0.08em",
                textTransform: "uppercase",
                color: "#94a3b8",
              }}
            >
              Relacionamento & Atendimento Técnico
            </Typography>

            <Typography
              component="h1"
              id="contact-intro-heading"
              variant="h1"
              sx={{
                fontSize: { xs: "2rem", sm: "2.75rem", md: "3.25rem" },
                fontWeight: 800,
                color: "#ffffff",
                letterSpacing: "-0.02em",
                lineHeight: { xs: 1.2, md: 1.15 },
                textWrap: "balance",
              }}
            >
              Fale com a Arqueatec
            </Typography>

            <Typography
              variant="body1"
              sx={{
                color: "#cbd5e1",
                fontSize: { xs: "1.05rem", sm: "1.15rem" },
                lineHeight: 1.6,
                maxWidth: "760px",
              }}
            >
              Converse diretamente com os pesquisadores e fundadores da primeira formulação brasileira em nanobiogel retardante de chamas. Tire dúvidas técnicas sobre o NoFire, solicite ensaios em lavoura ou estabeleça parcerias institucionais.
            </Typography>
          </Stack>
        </Container>
      </Box>

      {/* Seção Principal de Conteúdo: Formulário de Contato + Painel Institucional */}
      <Box
        component="section"
        sx={{
          bgcolor: "#f8fafc",
          py: { xs: 6, sm: 8, md: 10 },
          borderBottom: "1px solid",
          borderColor: "#e2e8f0",
        }}
      >
        <Container maxWidth="lg">
          <Stack spacing={{ xs: 6, md: 8 }}>
            {/* Grid 2 colunas: Formulário na esquerda + Suporte/Privacidade na direita */}
            <Grid container spacing={4} alignItems="flex-start">
              <Grid size={{ xs: 12, lg: 7 }}>
                <ContactForm />
              </Grid>

              <Grid size={{ xs: 12, lg: 5 }}>
                <Stack spacing={3.5}>
                  <FoundersBridgeCard />
                  <PrivacyNoticeCard />
                </Stack>
              </Grid>
            </Grid>

            {/* Seção de Canais Oficiais Confirmados */}
            <Box component="section" aria-labelledby="official-channels-heading">
              <Stack spacing={1} sx={{ mb: 3.5, maxWidth: "720px" }}>
                <Typography
                  id="official-channels-heading"
                  variant="h4"
                  component="h2"
                  sx={{
                    fontWeight: 700,
                    color: "#0f172a",
                    letterSpacing: "-0.02em",
                    fontSize: { xs: "1.35rem", sm: "1.65rem" },
                  }}
                >
                  Acompanhe e Conecte-se pelos Canais Oficiais
                </Typography>
                <Typography variant="body2" sx={{ color: "#64748b", lineHeight: 1.6 }}>
                  Acompanhe o dia a dia das validações em lavoura, publicações científicas e novidades institucionais nos nossos canais verificados:
                </Typography>
              </Stack>

              <Grid container spacing={3}>
                {CONTACT_CHANNELS.map((channel) => (
                  <Grid key={channel.id} size={{ xs: 12, md: 4 }}>
                    <ContactChannelCard channel={channel} />
                  </Grid>
                ))}
              </Grid>
            </Box>

            {/* Protocolo Operacional em 3 Etapas */}
            <ContactProtocolSteps />

            {/* Deep Links & Navegação Rápida */}
            <Paper
              elevation={0}
              sx={{
                p: { xs: 3, sm: 4 },
                bgcolor: "#ffffff",
                borderRadius: 3,
                border: "1px solid #e2e8f0",
                display: "flex",
                flexDirection: { xs: "column", sm: "row" },
                alignItems: { xs: "stretch", sm: "center" },
                justifyContent: "space-between",
                gap: 2.5,
              }}
            >
              <Button
                component={RouterLink}
                to="/home"
                startIcon={<ArrowBackIcon />}
                variant="outlined"
                sx={{
                  color: "#475569",
                  borderColor: "#cbd5e1",
                  textTransform: "none",
                  fontWeight: 600,
                  borderRadius: 2,
                  py: 1,
                  px: 2.5,
                  "&:hover": {
                    borderColor: "#94a3b8",
                    bgcolor: "#f1f5f9",
                  },
                }}
              >
                Voltar ao Início
              </Button>

              <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
                <Button
                  component={RouterLink}
                  to="/tecnologia-exclusiva"
                  endIcon={<ScienceOutlinedIcon />}
                  variant="outlined"
                  sx={{
                    color: "#1976d2",
                    borderColor: "#bfdbfe",
                    bgcolor: "#eff6ff",
                    textTransform: "none",
                    fontWeight: 600,
                    borderRadius: 2,
                    py: 1,
                    px: 2.5,
                    "&:hover": {
                      bgcolor: "#dbeafe",
                      borderColor: "#93c5fd",
                    },
                  }}
                >
                  Tecnologia NoFire
                </Button>
                <Button
                  component={RouterLink}
                  to="/resultados-em-campo"
                  endIcon={<AssessmentOutlinedIcon />}
                  variant="contained"
                  sx={{
                    bgcolor: "#1976d2",
                    color: "#ffffff",
                    textTransform: "none",
                    fontWeight: 600,
                    borderRadius: 2,
                    py: 1,
                    px: 2.5,
                    boxShadow: "none",
                    "&:hover": {
                      bgcolor: "#1565c0",
                    },
                  }}
                >
                  Resultados em Campo
                </Button>
              </Stack>
            </Paper>
          </Stack>
        </Container>
      </Box>
    </Box>
  );
};

export default FaleComArqueatec;
