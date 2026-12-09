import React from "react";
import { Alert, Box, Button, Skeleton, Typography } from "@mui/material";
import Grid from "@mui/material/GridLegacy";
import CardNoticiaV2 from "./CardNoticiaV2";
import useReveal from "../hooks/useReveal";
import { formatarDataNoticia } from "../features/noticias/noticia-content";
import { useNoticias } from "../features/noticias/hooks";
import { useI18n } from "../i18n/useI18n";
import { ax } from "../theme";

const ALTURA_CARD = 420;

/** Seção editorial legada que lista as notícias publicadas pela API pública. */
const SecaoNoticias: React.FC = () => {
  const { ref, isVisible } = useReveal<HTMLDivElement>({ threshold: 0.2 });
  const { messages, t, formatDate } = useI18n();
  const { data, isPending, isError, refetch } = useNoticias({ size: 20 });
  const noticias = data?.itens ?? [];

  return (
    <Box
      ref={ref}
      component="section"
      aria-labelledby="legacy-news-heading"
      sx={{
        mt: 6,
        textAlign: "center",
        opacity: isVisible ? 1 : 0,
        transform: isVisible ? "translateX(0)" : "translateX(-60px)",
        transition: "opacity 0.85s ease, transform 0.85s ease",
        "@media (prefers-reduced-motion: reduce)": { transition: "none", transform: "none" },
      }}
    >
      <Typography
        variant="h3"
        component="h2"
        id="legacy-news-heading"
        sx={{
          display: "block",
          fontWeight: 800,
          letterSpacing: 1.2,
          color: ax.accentText,
        }}
      >
        {messages.home.localized.newsPillLabel}
      </Typography>

      <Typography variant="h6" sx={{ fontWeight: 700, mt: 0.5 }}>
        {messages.home.newsTitle}
      </Typography>

      <Typography variant="body1" color="text.secondary" sx={{ mt: 1.5, mb: 3 }}>
        {messages.news.articleIntro}
      </Typography>

      {isPending && (
        <Grid container spacing={3} justifyContent="center" role="status" aria-label={t("news.loading")} aria-busy="true">
          {[0, 1, 2].map((indice) => (
            <Grid item key={`esqueleto-${indice}`} xs={12} sm={6} md={4} sx={{ display: "flex", justifyContent: "center" }}>
              <Skeleton variant="rounded" width={345} height={ALTURA_CARD} sx={{ maxWidth: "100%", borderRadius: 2 }} />
            </Grid>
          ))}
        </Grid>
      )}

      {isError && (
        <Alert
          severity="error"
          role="status"
          sx={{ textAlign: "left" }}
          action={
            <Button color="inherit" size="small" onClick={() => void refetch()} sx={{ minHeight: 44 }}>
              {messages.common.retry}
            </Button>
          }
        >
          {t("news.loadError")}
        </Alert>
      )}

      {!isPending && !isError && noticias.length === 0 && (
        <Alert severity="info" role="status" sx={{ textAlign: "left" }}>
          {t("news.empty")}
        </Alert>
      )}

      {noticias.length > 0 && (
        <Grid container spacing={3} justifyContent="center">
          {noticias.map((noticia) => (
            <Grid
              item
              key={noticia.id}
              xs={12}
              sm={6}
              md={4}
              sx={{ display: "flex", justifyContent: "center" }}
            >
              <CardNoticiaV2
                slug={noticia.slug}
                titulo={noticia.titulo}
                descricao={noticia.resumo}
                imagem={noticia.capaUrl}
                alt={noticia.capaAlt}
                tag={noticia.tag}
                data={formatarDataNoticia(noticia, formatDate)}
              />
            </Grid>
          ))}
        </Grid>
      )}
    </Box>
  );
};

export default SecaoNoticias;
