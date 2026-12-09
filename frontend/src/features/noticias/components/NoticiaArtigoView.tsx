import React from "react";
import { Link as RouterLink } from "react-router-dom";
import { Box, Button, Chip, Container, Divider, Link, Paper, Stack, Typography } from "@mui/material";
import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import AccessTimeRoundedIcon from "@mui/icons-material/AccessTimeRounded";
import CalendarTodayRoundedIcon from "@mui/icons-material/CalendarTodayRounded";
import TranslateRoundedIcon from "@mui/icons-material/TranslateRounded";
import { useI18n } from "../../../i18n/useI18n";
import { getLocalizedPath } from "../../../i18n/locales";
import { ax, tint } from "../../../theme";
import { estimarTempoLeitura, ehLinkExterno, textoPlano, hrefPermitido } from "../documento-editorial";
import { formatarDataNoticia } from "../noticia-content";
import type { NoticiaView } from "../noticia-view";
import { ConteudoNoticia } from "./ConteudoNoticia";
import { IDIOMA_CONTEUDO } from "./estilos-artigo";

/**
 * Áreas substituíveis (usadas pelo editor da spec 027). Cada slot ocupa o lugar do conteúdo da
 * área e herda o contêiner e o estilo dela; o layout nunca é duplicado.
 */
export interface NoticiaArtigoSlots {
  /** Dentro do `<h1>`. */
  readonly titulo?: React.ReactNode;
  /** Dentro do parágrafo de resumo. */
  readonly resumo?: React.ReactNode;
  readonly contextoPublicacao?: React.ReactNode;
  /** No lugar da imagem de capa, mantendo a moldura decorativa. */
  readonly capa?: React.ReactNode;
  /** No lugar do corpo do artigo; o bloco de chamada final permanece. */
  readonly corpo?: React.ReactNode;
}

interface NoticiaArtigoViewProps {
  readonly noticia: NoticiaView;
  readonly slots?: NoticiaArtigoSlots;
  /** Seção "outras notícias" já pronta (o artigo não busca dados). */
  readonly relacionadas?: React.ReactNode;
}

const textoDoCorpo = (noticia: NoticiaView): string => {
  if (noticia.formato === "DOCUMENTO_V1") {
    return noticia.documento ? textoPlano(noticia.documento) : "";
  }
  return noticia.texto;
};

/**
 * Artigo público de uma notícia: cabeçalho (capa, título, resumo), corpo e chamada final.
 * Componente puro: não lê parâmetros de rota nem busca dados.
 */
export const NoticiaArtigoView: React.FC<NoticiaArtigoViewProps> = ({ noticia, slots, relacionadas }) => {
  const { locale, t, formatDate } = useI18n();
  const homeNewsPath = `${getLocalizedPath("/", locale)}#noticias`;
  const dataArtigo = formatarDataNoticia(noticia, formatDate);
  const minutos = estimarTempoLeitura(textoDoCorpo(noticia));
  const mostrarCapa = Boolean(slots?.capa) || Boolean(noticia.capaUrl);
  const destino = noticia.destino && hrefPermitido(noticia.destino) ? noticia.destino : undefined;

  return (
    <Box sx={{ bgcolor: ax.bgAlt, color: "text.primary" }}>
      <Box
        component="header"
        sx={{
          position: "relative",
          overflow: "hidden",
          bgcolor: ax.inverseBg,
          color: ax.inverseText,
          isolation: "isolate",
        }}
      >
        <Box
          aria-hidden="true"
          sx={{
            position: "absolute",
            inset: 0,
            zIndex: -1,
            background: `radial-gradient(circle at 14% 15%, ${tint(ax.inverseAccent, 28)}, transparent 34%), linear-gradient(120deg, ${ax.inverseBg} 0%, ${ax.inverseBg} 62%, ${ax.inverseSurface} 100%)`,
          }}
        />
        <Container maxWidth="lg" sx={{ py: { xs: 5, sm: 7, md: 10 } }}>
          <Link
            component={RouterLink}
            to={homeNewsPath}
            color="inherit"
            underline="hover"
            sx={{
              display: "inline-flex",
              alignItems: "center",
              gap: 0.75,
              minHeight: 44,
              mb: { xs: 3, md: 5 },
              color: ax.inverseMuted,
              fontWeight: 600,
              "&:focus-visible": { outline: `3px solid ${ax.inverseFire}`, outlineOffset: 3 },
            }}
          >
            <ArrowBackRoundedIcon aria-hidden="true" fontSize="small" />
            {t("news.localized.backToNews")}
          </Link>

          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: mostrarCapa
                ? { xs: "1fr", md: "minmax(0, .92fr) minmax(360px, 1.08fr)" }
                : "1fr",
              gap: { xs: 4, md: 7 },
              alignItems: "center",
            }}
          >
            <Stack spacing={{ xs: 2.5, md: 3 }}>
              <Stack direction="row" spacing={1} useFlexGap flexWrap="wrap" alignItems="center">
                <Chip
                  label={noticia.tag}
                  lang={IDIOMA_CONTEUDO}
                  size="small"
                  sx={{ bgcolor: ax.inverseFire, color: ax.onFire, fontWeight: 800 }}
                />
                {locale !== IDIOMA_CONTEUDO && (
                  <Chip
                    icon={<TranslateRoundedIcon aria-hidden="true" sx={{ fontSize: "1rem !important" }} />}
                    label={t("news.contentInPortuguese")}
                    size="small"
                    variant="outlined"
                    sx={{ color: ax.inverseText, borderColor: ax.inverseBorder, fontWeight: 600, "& .MuiChip-icon": { color: "inherit" } }}
                  />
                )}
                {dataArtigo && (
                  <Stack direction="row" spacing={0.75} alignItems="center">
                    <CalendarTodayRoundedIcon aria-hidden="true" sx={{ fontSize: 16, color: ax.inverseMuted }} />
                    <Typography variant="caption" sx={{ color: ax.inverseMuted, fontWeight: 600 }}>
                      {dataArtigo}
                    </Typography>
                  </Stack>
                )}
                <Stack direction="row" spacing={0.75} alignItems="center">
                  <AccessTimeRoundedIcon aria-hidden="true" sx={{ fontSize: 17, color: ax.inverseMuted }} />
                  <Typography variant="caption" sx={{ color: ax.inverseMuted, fontWeight: 600 }}>
                    {t("common.readingTime", { minutes: minutos })}
                  </Typography>
                </Stack>
              </Stack>

              <Typography
                component="h1"
                lang={IDIOMA_CONTEUDO}
                sx={{
                  maxWidth: 700,
                  fontSize: { xs: "clamp(2rem, 10vw, 3rem)", md: "clamp(3rem, 5vw, 4.75rem)" },
                  fontWeight: 800,
                  lineHeight: 1.02,
                  letterSpacing: "-0.045em",
                  textWrap: "balance",
                }}
              >
                {slots?.titulo ?? noticia.titulo}
              </Typography>
              <Typography
                variant="h6"
                component="p"
                lang={IDIOMA_CONTEUDO}
                sx={{ color: ax.inverseMuted, lineHeight: 1.6, fontWeight: 400, maxWidth: 650, textWrap: "pretty" }}
              >
                {slots?.resumo ?? noticia.resumo}
              </Typography>
            </Stack>

            {mostrarCapa && (
              <Box sx={{ position: "relative", pb: { xs: 1.5, md: 2.5 }, pr: { xs: 1.5, md: 2.5 } }}>
                <Box
                  aria-hidden="true"
                  sx={{
                    position: "absolute",
                    right: 0,
                    bottom: 0,
                    width: "70%",
                    height: "58%",
                    bgcolor: ax.inverseFire,
                    borderRadius: "4px 4px 26px 4px",
                  }}
                />
                {slots?.capa ?? (
                  <Box
                    component="img"
                    src={noticia.capaUrl}
                    alt={noticia.capaAlt ?? ""}
                    lang={IDIOMA_CONTEUDO}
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
                      boxShadow: `0 28px 70px ${ax.shadow}`,
                    }}
                  />
                )}
              </Box>
            )}
          </Box>
        </Container>
      </Box>

      <Container maxWidth="lg" sx={{ py: { xs: 7, md: 11 } }}>
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", md: "170px minmax(0, 720px)" },
            gap: { xs: 3, md: 7 },
            justifyContent: "center",
          }}
        >
          <Box component="aside" aria-label={t("news.articleContext")}>
            <Typography variant="overline" sx={{ color: "primary.dark", fontWeight: 800, letterSpacing: ".12em" }}>
              {t("news.articleContext")}
            </Typography>
            <Divider sx={{ my: 1.5, borderColor: ax.fireSolid, borderBottomWidth: 3, width: 48 }} />
            {slots?.contextoPublicacao ?? (noticia.contextoPublicacao !== "" && (
              <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.65 }} lang={IDIOMA_CONTEUDO}>
                {noticia.contextoPublicacao ?? t("news.articleIntro")}
              </Typography>
            ))}
          </Box>

          <Box component="article" lang={IDIOMA_CONTEUDO} aria-label={`${t("news.articleContext")}: ${noticia.titulo}`}>
            {slots?.corpo ?? <ConteudoNoticia noticia={noticia} />}

            {destino && (
              <Paper
                elevation={0}
                lang={locale}
                sx={{ mt: 5, p: { xs: 3, sm: 4 }, bgcolor: ax.surfaceSunken, borderLeft: `4px solid ${ax.accentSolid}`, borderRadius: "0 16px 16px 0" }}
              >
                <Typography variant="h6" component="h2" sx={{ fontWeight: 800, mb: 1 }}>
                  {t("news.continueReading")}
                </Typography>
                {ehLinkExterno(destino) ? (
                  <Button
                    href={destino}
                    target="_blank"
                    rel="noopener noreferrer"
                    endIcon={<ArrowForwardRoundedIcon aria-hidden="true" />}
                    sx={{ minHeight: 44, px: 0, fontWeight: 800 }}
                  >
                    {t("news.localized.readMore")}
                  </Button>
                ) : (
                  <Button
                    component={RouterLink}
                    to={getLocalizedPath(destino, locale)}
                    endIcon={<ArrowForwardRoundedIcon aria-hidden="true" />}
                    sx={{ minHeight: 44, px: 0, fontWeight: 800 }}
                  >
                    {t("news.localized.readMore")}
                  </Button>
                )}
              </Paper>
            )}
          </Box>
        </Box>
      </Container>

      {relacionadas}
    </Box>
  );
};

export default NoticiaArtigoView;
