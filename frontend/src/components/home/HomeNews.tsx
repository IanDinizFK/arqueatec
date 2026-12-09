import React, { useState, useRef, useEffect } from "react";
import { Link as RouterLink } from "react-router-dom";
import {
  Alert,
  Box,
  Button,
  Chip,
  Container,
  IconButton,
  Paper,
  Skeleton,
  Stack,
  Typography,
} from "@mui/material";
import ArrowBackIosNewRoundedIcon from "@mui/icons-material/ArrowBackIosNewRounded";
import ArrowForwardIosRoundedIcon from "@mui/icons-material/ArrowForwardIosRounded";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import NewspaperOutlinedIcon from "@mui/icons-material/NewspaperOutlined";
import TranslateRoundedIcon from "@mui/icons-material/TranslateRounded";
import { ScrollReveal } from "../common/ScrollReveal";
import { formatarDataNoticia, getNoticiaPath } from "../../features/noticias/noticia-content";
import { useNoticias } from "../../features/noticias/hooks";
import type { NoticiaView } from "../../features/noticias/noticia-view";
import { IDIOMA_CONTEUDO } from "../../features/noticias/components/estilos-artigo";
import { useI18n } from "../../i18n/useI18n";
import { getLocalizedPath } from "../../i18n/locales";
import { ax, tint } from "../../theme";
import useMediaQuery from "@mui/material/useMediaQuery";

interface HomeNewsHeaderProps {
  onPrev?: () => void;
  onNext?: () => void;
  /** Oculta os controles do carrossel quando não há o que navegar. */
  showControls?: boolean;
}

/**
 * HomeNewsHeader
 * Cabeçalho e controles do carrossel com revelação independente.
 */
export const HomeNewsHeader: React.FC<HomeNewsHeaderProps> = ({ onPrev, onNext, showControls = true }) => {
  const { messages } = useI18n();
  return (
    <ScrollReveal variant="fadeUp">
      <Stack
        direction="row"
        alignItems="flex-end"
        justifyContent="space-between"
        sx={{ mb: { xs: 4, md: 6 } }}
      >
        <Box sx={{ maxWidth: "720px" }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 1.5 }}>
            <Chip
              icon={<NewspaperOutlinedIcon aria-hidden="true" sx={{ fontSize: "1rem !important" }} />}
              label={messages.home.localized.newsPillLabel}
              size="small"
              sx={{
                bgcolor: tint(ax.accentSolid, 8),
                color: "primary.main",
                fontWeight: 700,
                fontSize: "0.75rem",
                borderRadius: 1.5,
              }}
            />
          </Box>

          <Typography
            id="news-section-heading"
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
            {messages.home.newsTitle}
          </Typography>
        </Box>

        {/* Controles de Navegação Circular com feedback de toque */}
        {showControls && (
        <Stack direction="row" spacing={1.5}>
          <IconButton
            onClick={onPrev}
            aria-label={messages.home.localized.newsPreviousAria}
            sx={{
              width: 44,
              height: 44,
              minWidth: 44,
              minHeight: 44,
              border: "1px solid",
              borderColor: ax.border,
              bgcolor: ax.surface,
              color: "text.primary",
              transition: "background-color 0.2s ease, border-color 0.2s ease, transform 0.15s ease",
              "&:hover": {
                bgcolor: ax.bgAlt,
                borderColor: ax.border,
                transform: "translateX(-2px)",
              },
              "&:focus-visible": {
                outline: `2px solid ${ax.focus}`,
                outlineOffset: 2,
              },
              "@media (prefers-reduced-motion: reduce)": {
                transition: "none",
                "&:hover": {
                  transform: "none",
                },
              },
            }}
          >
            <ArrowBackIosNewRoundedIcon aria-hidden="true" sx={{ fontSize: 16 }} />
          </IconButton>

          <IconButton
            onClick={onNext}
            aria-label={messages.home.localized.newsNextAria}
            sx={{
              width: 44,
              height: 44,
              minWidth: 44,
              minHeight: 44,
              border: "1px solid",
              borderColor: ax.border,
              bgcolor: ax.surface,
              color: "text.primary",
              transition: "background-color 0.2s ease, border-color 0.2s ease, transform 0.15s ease",
              "&:hover": {
                bgcolor: ax.bgAlt,
                borderColor: ax.border,
                transform: "translateX(2px)",
              },
              "&:focus-visible": {
                outline: `2px solid ${ax.focus}`,
                outlineOffset: 2,
              },
              "@media (prefers-reduced-motion: reduce)": {
                transition: "none",
                "&:hover": {
                  transform: "none",
                },
              },
            }}
          >
            <ArrowForwardIosRoundedIcon aria-hidden="true" sx={{ fontSize: 16 }} />
          </IconButton>
        </Stack>
        )}
      </Stack>
    </ScrollReveal>
  );
};

interface HomeNewsCardProps {
  item: NoticiaView;
}

/**
 * HomeNewsCard
 * Card individual de notícia com acabamento premium e overlay escuro.
 */
export const HomeNewsCard: React.FC<HomeNewsCardProps> = ({ item }) => {
  const { locale, messages, t, formatDate } = useI18n();
  const data = formatarDataNoticia(item, formatDate);
  return (
    <Paper
      component="article"
      elevation={0}
      sx={{
        position: "relative",
        borderRadius: 4,
        overflow: "hidden",
        height: { xs: 440, sm: 460, md: 480 },
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        p: { xs: 3, sm: 3.5 },
        boxShadow: `0 8px 30px ${ax.shadow}`,
        border: "1px solid",
        borderColor: ax.border,
        transition: "transform 0.3s ease, box-shadow 0.3s ease",
        "&:hover": {
          transform: "translateY(-5px)",
          boxShadow: `0 18px 42px ${ax.shadow}`,
          "& .news-bg-image": {
            transform: "scale(1.06)",
          },
        },
        "@media (prefers-reduced-motion: reduce)": {
          transition: "none",
          "&:hover": {
            transform: "none",
            "& .news-bg-image": {
              transform: "none",
            },
          },
        },
      }}
    >
      {/* Imagem de Fundo com zoom suave e dimensões explícitas anti-CLS */}
      {item.capaUrl && (
      <Box
        className="news-bg-image"
        component="img"
        src={item.capaUrl}
        alt={item.capaAlt ?? ""}
        lang={IDIOMA_CONTEUDO}
        loading="lazy"
        width={480}
        height={480}
        sx={{
          position: "absolute",
          top: 0,
          left: 0,
          width: "100%",
          height: "100%",
          objectFit: "cover",
          objectPosition: "center top",
          zIndex: 0,
          transition: "transform 0.4s ease",
          "@media (prefers-reduced-motion: reduce)": {
            transition: "none",
          },
        }}
      />
      )}

      {/* Overlay de Gradiente Escuro garantindo legibilidade e eliminando conflito com textos da imagem */}
      <Box
        aria-hidden="true"
        sx={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          zIndex: 1,
          background:
            `linear-gradient(180deg, ${tint(ax.inverseBg, 15)} 0%, ${tint(ax.inverseBg, 35)} 26%, ${tint(ax.inverseBg, 90)} 42%, ${ax.inverseBg} 55%, ${ax.inverseBg} 100%)`,
          pointerEvents: "none",
        }}
      />

      {/* Topo do Card: Pill de Categoria e Data da Notícia */}
      <Box
        sx={{
          position: "relative",
          zIndex: 2,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 1,
        }}
      >
        <Chip
          label={item.tag}
          lang={IDIOMA_CONTEUDO}
          size="small"
          sx={{
            bgcolor: tint(ax.inverseText, 22),
            backdropFilter: "blur(8px)",
            color: ax.inverseText,
            fontWeight: 600,
            fontSize: "0.75rem",
            borderRadius: 10,
            border: `1px solid ${ax.inverseBorder}`,
          }}
        />
        {locale !== IDIOMA_CONTEUDO && (
          <Chip
            icon={<TranslateRoundedIcon aria-hidden="true" sx={{ fontSize: "0.9rem !important" }} />}
            label={t("news.contentInPortuguese")}
            size="small"
            sx={{
              bgcolor: tint(ax.inverseBg, 65),
              backdropFilter: "blur(6px)",
              color: ax.inverseText,
              fontWeight: 600,
              fontSize: "0.7rem",
              borderRadius: 10,
              border: `1px solid ${ax.inverseBorder}`,
              "& .MuiChip-icon": { color: "inherit" },
            }}
          />
        )}
        {data && (
          <Chip
            label={data}
            size="small"
            sx={{
              bgcolor: tint(ax.inverseBg, 65),
              backdropFilter: "blur(6px)",
              color: ax.inverseMuted,
              fontWeight: 500,
              fontSize: "0.7rem",
              borderRadius: 10,
              border: `1px solid ${ax.inverseBorder}`,
            }}
          />
        )}
      </Box>

      {/* Conteúdo Inferior: Título, Resumo e "Ler Mais →" */}
      <Stack spacing={1.5} sx={{ position: "relative", zIndex: 2 }}>
        <Typography
          variant="h3"
          component="h3"
          lang={IDIOMA_CONTEUDO}
          sx={{
            fontSize: { xs: "1.15rem", sm: "1.25rem" },
            fontWeight: 700,
            color: ax.inverseText,
            lineHeight: 1.35,
            textWrap: "balance",
          }}
        >
          {item.titulo}
        </Typography>

        <Typography
          variant="body2"
          lang={IDIOMA_CONTEUDO}
          sx={{
            color: ax.inverseMuted,
            lineHeight: 1.5,
            display: "-webkit-box",
            WebkitLineClamp: 3,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
            textWrap: "pretty",
          }}
        >
          {item.resumo}
        </Typography>

        {/* Chamada "Ler Mais →" em âmbar/dourado */}
        <Box sx={{ pt: 1 }}>
          <Button
            component={RouterLink}
            to={getLocalizedPath(getNoticiaPath(item.slug), locale)}
            size="small"
            endIcon={<ArrowForwardRoundedIcon aria-hidden="true" sx={{ fontSize: 16 }} />}
            aria-label={messages.home.localized.newsReadMoreAria.replace("{title}", item.titulo)}
            sx={{
              p: 0,
              minHeight: 44,
              color: ax.inverseFire,
              fontWeight: 700,
              fontSize: "0.9375rem",
              textTransform: "none",
              display: "inline-flex",
              alignItems: "center",
              "&:hover": {
                bgcolor: "transparent",
                color: ax.inverseFire,
                textDecoration: "underline",
              },
              "&:focus-visible": {
                outline: `2px solid ${ax.inverseFire}`,
                outlineOffset: 4,
                borderRadius: 1,
              },
            }}
          >
            {messages.common.readMore}
          </Button>
        </Box>
      </Stack>
    </Paper>
  );
};

/**
 * HomeNewsCTA
 * Botão centralizado de rodapé com ScrollReveal.
 */
export const HomeNewsCTA: React.FC = () => {
  return (
    <ScrollReveal variant="fadeUp" delay={0.15}>
      <Box sx={{ mt: { xs: 5, md: 7 }, textAlign: "center" }}>
        <Button
          component={RouterLink}
          to="/fale-com-a-arqueatec"
          endIcon={<ArrowForwardRoundedIcon aria-hidden="true" />}
          aria-label="Ver todos os artigos e publicações da Arqueatec"
          sx={{
            fontWeight: 700,
            fontSize: "1rem",
            color: ax.accentText,
            textTransform: "none",
            minHeight: 48,
            px: 2,
            transition: "background-color 0.2s ease, transform 0.2s ease",
            "&:hover": {
              bgcolor: tint(ax.accentSolid, 6),
              textDecoration: "underline",
              transform: "translateY(-1px)",
            },
            "&:focus-visible": {
              outline: `2px solid ${ax.focus}`,
              outlineOffset: 2,
            },
            "@media (prefers-reduced-motion: reduce)": {
              transition: "none",
              "&:hover": {
                transform: "none",
              },
            },
          }}
        >
          Ver Todos os Artigos
        </Button>
      </Box>
    </ScrollReveal>
  );
};

/** Carrossel de notícias sem repetir cards quando há poucos itens publicados. */
const HomeNewsCarousel: React.FC<{ news: readonly NoticiaView[] }> = ({ news }) => {
  const medio = useMediaQuery("(min-width:600px)");
  const grande = useMediaQuery("(min-width:900px)");
  const porPagina = grande ? 3 : medio ? 2 : 1;
  const ultimoIndice = Math.max(0, news.length - porPagina);
  const [currentIndex, setCurrentIndex] = useState(0);
  const touchStartXRef = useRef<number | null>(null);

  useEffect(() => {
    setCurrentIndex((atual) => Math.min(atual, ultimoIndice));
  }, [ultimoIndice]);

  const handlePrev = () => setCurrentIndex((atual) => atual <= 0 ? ultimoIndice : atual - 1);
  const handleNext = () => setCurrentIndex((atual) => atual >= ultimoIndice ? 0 : atual + 1);

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartXRef.current === null || ultimoIndice === 0) return;
    const deltaX = e.changedTouches[0].clientX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (deltaX < -40) handleNext();
    else if (deltaX > 40) handlePrev();
  };

  return (
    <>
      <HomeNewsHeader onPrev={handlePrev} onNext={handleNext} showControls={ultimoIndice > 0} />
      <ScrollReveal variant="fadeUp" delay={0.1}>
        <Box
          sx={{ overflow: "hidden", width: "100%", py: 1.5, mx: "auto", "--carousel-gap": { xs: "16px", sm: "20px", md: "24px" }, "--cards-per-view": { xs: 1, sm: 2, md: 3 } }}
          onTouchStart={(e: React.TouchEvent) => { touchStartXRef.current = e.touches[0].clientX; }}
          onTouchEnd={handleTouchEnd}
        >
          <Box sx={{
            display: "flex",
            gap: "var(--carousel-gap)",
            transform: `translateX(calc(-1 * ${Math.min(currentIndex, ultimoIndice)} * (100% + var(--carousel-gap)) / var(--cards-per-view)))`,
            transition: "transform 0.48s cubic-bezier(0.25, 1, 0.5, 1)",
            "@media (prefers-reduced-motion: reduce)": { transition: "none" },
          }}>
            {news.map((item) => (
              <Box key={item.id} sx={{
                flex: "0 0 calc((100% - (var(--cards-per-view) - 1) * var(--carousel-gap)) / var(--cards-per-view))",
                maxWidth: "calc((100% - (var(--cards-per-view) - 1) * var(--carousel-gap)) / var(--cards-per-view))",
                minWidth: 0,
              }}>
                <HomeNewsCard item={item} />
              </Box>
            ))}
          </Box>
        </Box>
      </ScrollReveal>
    </>
  );
};

const CARDS_ESQUELETO = 3;

/** Reserva a altura dos cards (sem deslocamento de layout) enquanto a API responde. */
const HomeNewsCarregando: React.FC = () => (
  <Box
    sx={{
      display: "grid",
      gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)", md: "repeat(3, 1fr)" },
      gap: { xs: "16px", sm: "20px", md: "24px" },
      py: 1.5,
    }}
  >
    {Array.from({ length: CARDS_ESQUELETO }, (_, indice) => (
      <Skeleton
        key={`esqueleto-${indice}`}
        variant="rounded"
        animation="wave"
        sx={{
          height: { xs: 440, sm: 460, md: 480 },
          borderRadius: 4,
          display: {
            xs: indice < 1 ? "block" : "none",
            sm: indice < 2 ? "block" : "none",
            md: "block",
          },
        }}
      />
    ))}
  </Box>
);

/**
 * HomeNews
 * Seção de notícias da Home, alimentada por `GET /api/v1/public/noticias` (spec 026).
 * Trata carregamento, erro e lista vazia de forma acessível.
 */
export const HomeNews: React.FC = () => {
  const { messages, t } = useI18n();
  const { data, isPending, isError, refetch } = useNoticias({ size: 3 });
  const noticias = data?.itens ?? [];

  let corpo: React.ReactNode;
  if (isPending) {
    corpo = (
      <>
        <HomeNewsHeader showControls={false} />
        <Box role="status" aria-label={t("news.loading")} aria-busy="true">
          <HomeNewsCarregando />
        </Box>
      </>
    );
  } else if (isError) {
    corpo = (
      <>
        <HomeNewsHeader showControls={false} />
        <Alert
          severity="error"
          role="status"
          action={
            <Button color="inherit" size="small" onClick={() => void refetch()} sx={{ minHeight: 44 }}>
              {messages.common.retry}
            </Button>
          }
        >
          {t("news.loadError")}
        </Alert>
      </>
    );
  } else if (noticias.length === 0) {
    corpo = (
      <>
        <HomeNewsHeader showControls={false} />
        <Alert severity="info" role="status">
          {t("news.empty")}
        </Alert>
      </>
    );
  } else {
    corpo = <HomeNewsCarousel key={noticias.map((noticia) => noticia.id).join("|")} news={noticias} />;
  }

  return (
    <Box
      component="section"
      id="noticias"
      aria-labelledby="news-section-heading"
      sx={{
        py: { xs: 8, sm: 10, md: 12 },
        bgcolor: ax.surface,
      }}
    >
      <Container maxWidth="lg">{corpo}</Container>
    </Box>
  );
};

export default HomeNews;
