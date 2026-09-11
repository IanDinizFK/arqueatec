import React from "react";
import { Link as RouterLink, useParams } from "react-router-dom";
import {
  Box,
  Button,
  Chip,
  Container,
  Divider,
  Link,
  Paper,
  Stack,
  Typography,
} from "@mui/material";
import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import AccessTimeRoundedIcon from "@mui/icons-material/AccessTimeRounded";
import CalendarTodayRoundedIcon from "@mui/icons-material/CalendarTodayRounded";
import {
  buscarNoticiaMock,
  getNoticiaPath,
  listarNoticiasRelacionadas,
  separarParagrafos,
} from "../features/noticias/noticia-content";
import NotFound from "./NotFound";

const estimarTempoLeitura = (conteudo: string): number =>
  Math.max(1, Math.ceil(conteudo.trim().split(/\s+/).length / 180));

const NoticiaDetalhe: React.FC = () => {
  const { noticiaId } = useParams<{ noticiaId: string }>();
  const noticia = buscarNoticiaMock(noticiaId);

  if (!noticia || !noticia.fullContent) {
    return <NotFound />;
  }

  const paragrafos = separarParagrafos(noticia.fullContent);
  const relacionadas = listarNoticiasRelacionadas(noticia.id);

  return (
    <Box sx={{ bgcolor: "#f5f8f7", color: "text.primary" }}>
      <Box
        component="header"
        sx={{
          position: "relative",
          overflow: "hidden",
          bgcolor: "#071d2b",
          color: "#ffffff",
          isolation: "isolate",
        }}
      >
        <Box
          aria-hidden="true"
          sx={{
            position: "absolute",
            inset: 0,
            zIndex: -1,
            background:
              "radial-gradient(circle at 14% 15%, rgba(25,118,210,.28), transparent 34%), linear-gradient(120deg, #071d2b 0%, #0b2632 62%, #123a3b 100%)",
          }}
        />
        <Container maxWidth="lg" sx={{ py: { xs: 5, sm: 7, md: 10 } }}>
          <Link
            component={RouterLink}
            to="/#noticias"
            color="inherit"
            underline="hover"
            sx={{
              display: "inline-flex",
              alignItems: "center",
              gap: 0.75,
              minHeight: 44,
              mb: { xs: 3, md: 5 },
              color: "#dce8eb",
              fontWeight: 600,
              "&:focus-visible": { outline: "3px solid #f59e0b", outlineOffset: 3 },
            }}
          >
            <ArrowBackRoundedIcon aria-hidden="true" fontSize="small" />
            Voltar às notícias
          </Link>

          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "1fr", md: "minmax(0, .92fr) minmax(360px, 1.08fr)" },
              gap: { xs: 4, md: 7 },
              alignItems: "center",
            }}
          >
            <Stack spacing={{ xs: 2.5, md: 3 }}>
              <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap" alignItems="center">
                <Chip
                  label={noticia.tag}
                  size="small"
                  sx={{ bgcolor: "#f59e0b", color: "#171007", fontWeight: 800 }}
                />
                {noticia.date && (
                  <Stack direction="row" spacing={0.75} alignItems="center">
                    <CalendarTodayRoundedIcon aria-hidden="true" sx={{ fontSize: 16, color: "#a9c1c8" }} />
                    <Typography variant="caption" sx={{ color: "#dce8eb", fontWeight: 600 }}>
                      {noticia.date}
                    </Typography>
                  </Stack>
                )}
                <Stack direction="row" spacing={0.75} alignItems="center">
                  <AccessTimeRoundedIcon aria-hidden="true" sx={{ fontSize: 17, color: "#a9c1c8" }} />
                  <Typography variant="caption" sx={{ color: "#dce8eb", fontWeight: 600 }}>
                    {estimarTempoLeitura(noticia.fullContent)} min de leitura
                  </Typography>
                </Stack>
              </Stack>

              <Typography
                component="h1"
                sx={{
                  maxWidth: 700,
                  fontSize: { xs: "clamp(2rem, 10vw, 3rem)", md: "clamp(3rem, 5vw, 4.75rem)" },
                  fontWeight: 800,
                  lineHeight: 1.02,
                  letterSpacing: "-0.045em",
                  textWrap: "balance",
                }}
              >
                {noticia.title}
              </Typography>
              <Typography
                variant="h6"
                component="p"
                sx={{ color: "#c4d5da", lineHeight: 1.6, fontWeight: 400, maxWidth: 650, textWrap: "pretty" }}
              >
                {noticia.excerpt}
              </Typography>
            </Stack>

            <Box sx={{ position: "relative", pb: { xs: 1.5, md: 2.5 }, pr: { xs: 1.5, md: 2.5 } }}>
              <Box
                aria-hidden="true"
                sx={{
                  position: "absolute",
                  right: 0,
                  bottom: 0,
                  width: "70%",
                  height: "58%",
                  bgcolor: "#f59e0b",
                  borderRadius: "4px 4px 26px 4px",
                }}
              />
              <Box
                component="img"
                src={noticia.image}
                alt={noticia.alt}
                width={720}
                height={640}
                fetchPriority="high"
                sx={{
                  position: "relative",
                  display: "block",
                  width: "100%",
                  height: { xs: 320, sm: 460, md: 640 },
                  objectFit: "cover",
                  objectPosition: "center top",
                  borderRadius: "4px 4px 24px 4px",
                  boxShadow: "0 28px 70px rgba(0,0,0,.34)",
                }}
              />
            </Box>
          </Box>
        </Container>
      </Box>

      <Container maxWidth="lg" sx={{ py: { xs: 7, md: 11 } }}>
        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "170px minmax(0, 720px)" }, gap: { xs: 3, md: 7 }, justifyContent: "center" }}>
          <Box component="aside" aria-label="Sobre esta publicação">
            <Typography variant="overline" sx={{ color: "primary.dark", fontWeight: 800, letterSpacing: ".12em" }}>
              Arqueatec em foco
            </Typography>
            <Divider sx={{ my: 1.5, borderColor: "#f59e0b", borderBottomWidth: 3, width: 48 }} />
            <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.65 }}>
              Pesquisa, inovação e proteção sustentável contra o fogo.
            </Typography>
          </Box>

          <Box component="article" aria-label={`Conteúdo da notícia: ${noticia.title}`}>
            {paragrafos.map((paragrafo) => (
              <Typography
                key={paragrafo}
                component="p"
                sx={{
                  m: 0,
                  mb: 3,
                  fontSize: { xs: "1.0625rem", sm: "1.15rem" },
                  lineHeight: 1.85,
                  color: "#263940",
                  textAlign: "justify",
                  hyphens: "auto",
                  textWrap: "pretty",
                  "&:first-of-type::first-letter": {
                    float: "left",
                    mr: 1.25,
                    mt: 0.7,
                    color: "primary.dark",
                    fontSize: "3.8rem",
                    fontWeight: 800,
                    lineHeight: 0.75,
                  },
                }}
              >
                {paragrafo}
              </Typography>
            ))}

            {noticia.href && (
              <Paper elevation={0} sx={{ mt: 5, p: { xs: 3, sm: 4 }, bgcolor: "#e7f2ef", borderLeft: "4px solid #16836b", borderRadius: "0 16px 16px 0" }}>
                <Typography variant="h6" component="h2" sx={{ fontWeight: 800, mb: 1 }}>
                  Continue conhecendo a Arqueatec
                </Typography>
                <Button component={RouterLink} to={noticia.href} endIcon={<ArrowForwardRoundedIcon aria-hidden="true" />} sx={{ minHeight: 44, px: 0, fontWeight: 800 }}>
                  Saiba mais sobre este trabalho
                </Button>
              </Paper>
            )}
          </Box>
        </Box>
      </Container>

      <Box component="section" aria-labelledby="outras-noticias" sx={{ bgcolor: "#e8efed", py: { xs: 7, md: 10 } }}>
        <Container maxWidth="lg">
          <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" alignItems={{ xs: "flex-start", sm: "flex-end" }} gap={2} sx={{ mb: 4 }}>
            <Box>
              <Typography variant="overline" sx={{ color: "#16735f", fontWeight: 800, letterSpacing: ".12em" }}>Continue lendo</Typography>
              <Typography id="outras-noticias" component="h2" variant="h4" sx={{ fontWeight: 800, letterSpacing: "-.025em" }}>Outras notícias</Typography>
            </Box>
            <Button component={RouterLink} to="/#noticias" endIcon={<ArrowForwardRoundedIcon aria-hidden="true" />} sx={{ minHeight: 44, fontWeight: 700 }}>Ver notícias na Home</Button>
          </Stack>
          <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(3, 1fr)" }, gap: 2.5 }}>
            {relacionadas.map((item) => (
              <Paper
                key={item.id}
                component={RouterLink}
                to={getNoticiaPath(item.id)}
                elevation={0}
                sx={{
                  display: "flex",
                  flexDirection: "column",
                  minHeight: 230,
                  p: 3,
                  color: "inherit",
                  textDecoration: "none",
                  borderRadius: 3,
                  border: "1px solid #d3dfdc",
                  transition: "transform .2s ease, box-shadow .2s ease",
                  "&:hover": { transform: "translateY(-3px)", boxShadow: "0 14px 32px rgba(15,45,47,.1)" },
                  "&:focus-visible": { outline: "3px solid #1976d2", outlineOffset: 3 },
                  "@media (prefers-reduced-motion: reduce)": { transition: "none", "&:hover": { transform: "none" } },
                }}
              >
                <Typography variant="caption" sx={{ color: "#16735f", fontWeight: 800 }}>{item.tag}</Typography>
                <Typography component="h3" variant="h6" sx={{ mt: 1.25, fontWeight: 800, lineHeight: 1.3, textWrap: "balance" }}>{item.title}</Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5, lineHeight: 1.6 }}>{item.excerpt}</Typography>
                <Typography component="span" sx={{ mt: "auto", pt: 2.5, color: "primary.main", fontWeight: 800 }}>Ler notícia →</Typography>
              </Paper>
            ))}
          </Box>
        </Container>
      </Box>
    </Box>
  );
};

export default NoticiaDetalhe;
