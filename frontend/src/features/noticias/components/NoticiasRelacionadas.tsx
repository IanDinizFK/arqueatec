import React from "react";
import { Link as RouterLink } from "react-router-dom";
import { Box, Button, Container, Paper, Skeleton, Stack, Typography } from "@mui/material";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import { useI18n } from "../../../i18n/useI18n";
import { getLocalizedPath } from "../../../i18n/locales";
import { ax } from "../../../theme";
import { useNoticiasRelacionadas } from "../hooks";
import { getNoticiaPath } from "../noticia-content";
import { IDIOMA_CONTEUDO } from "./estilos-artigo";

interface NoticiasRelacionadasProps {
  readonly slug: string;
  readonly limite?: number;
}

const ALTURA_CARD = 230;

/**
 * Seção "Outras notícias" do detalhe. Enquanto carrega, reserva o espaço dos cartões (sem CLS);
 * se a consulta falhar ou não houver outras notícias, a seção é omitida e o artigo segue legível.
 */
export const NoticiasRelacionadas: React.FC<NoticiasRelacionadasProps> = ({ slug, limite = 3 }) => {
  const { locale, t } = useI18n();
  const { data, isPending } = useNoticiasRelacionadas(slug, limite);
  const homeNewsPath = `${getLocalizedPath("/", locale)}#noticias`;

  if (!isPending && (!data || data.length === 0)) return null;

  return (
    <Box component="section" aria-labelledby="outras-noticias" sx={{ bgcolor: ax.surfaceSunken, py: { xs: 7, md: 10 } }}>
      <Container maxWidth="lg">
        <Stack
          direction={{ xs: "column", sm: "row" }}
          justifyContent="space-between"
          alignItems={{ xs: "flex-start", sm: "flex-end" }}
          gap={2}
          sx={{ mb: 4 }}
        >
          <Box>
            <Typography variant="overline" sx={{ color: ax.accentText, fontWeight: 800, letterSpacing: ".12em" }}>
              {t("news.continueReading")}
            </Typography>
            <Typography id="outras-noticias" component="h2" variant="h4" sx={{ fontWeight: 800, letterSpacing: "-.025em" }}>
              {t("news.otherNews")}
            </Typography>
          </Box>
          <Button
            component={RouterLink}
            to={homeNewsPath}
            endIcon={<ArrowForwardRoundedIcon aria-hidden="true" />}
            sx={{ minHeight: 44, fontWeight: 700 }}
          >
            {t("news.localized.homeNews")}
          </Button>
        </Stack>

        <Box
          sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(3, 1fr)" }, gap: 2.5 }}
          aria-busy={isPending}
        >
          {isPending
            ? Array.from({ length: limite }, (_, indice) => (
                <Skeleton
                  key={`esqueleto-${indice}`}
                  variant="rounded"
                  animation="wave"
                  sx={{ height: ALTURA_CARD, borderRadius: 3 }}
                />
              ))
            : data?.map((item) => (
                <Paper
                  key={item.id}
                  component={RouterLink}
                  to={getLocalizedPath(getNoticiaPath(item.slug), locale)}
                  elevation={0}
                  sx={{
                    display: "flex",
                    flexDirection: "column",
                    minHeight: ALTURA_CARD,
                    p: 3,
                    color: "inherit",
                    textDecoration: "none",
                    borderRadius: 3,
                    border: `1px solid ${ax.border}`,
                    transition: "transform .2s ease, box-shadow .2s ease",
                    "&:hover": { transform: "translateY(-3px)", boxShadow: `0 14px 32px ${ax.shadow}` },
                    "&:focus-visible": { outline: `3px solid ${ax.focus}`, outlineOffset: 3 },
                    "@media (prefers-reduced-motion: reduce)": { transition: "none", "&:hover": { transform: "none" } },
                  }}
                >
                  <Typography lang={IDIOMA_CONTEUDO} variant="caption" sx={{ color: ax.accentText, fontWeight: 800 }}>
                    {item.tag}
                  </Typography>
                  <Typography lang={IDIOMA_CONTEUDO} component="h3" variant="h6" sx={{ mt: 1.25, fontWeight: 800, lineHeight: 1.3, textWrap: "balance" }}>
                    {item.titulo}
                  </Typography>
                  <Typography lang={IDIOMA_CONTEUDO} variant="body2" color="text.secondary" sx={{ mt: 1.5, lineHeight: 1.6 }}>
                    {item.resumo}
                  </Typography>
                  <Typography component="span" sx={{ mt: "auto", pt: 2.5, color: "primary.main", fontWeight: 800 }}>
                    {t("news.localized.readMore")}
                  </Typography>
                </Paper>
              ))}
        </Box>
      </Container>
    </Box>
  );
};

export default NoticiasRelacionadas;
