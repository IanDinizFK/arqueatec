import React, { useState, useRef, useEffect } from "react";
import { Link as RouterLink } from "react-router-dom";
import {
  Box,
  Button,
  Chip,
  Container,
  IconButton,
  Paper,
  Stack,
  Typography,
  alpha,
} from "@mui/material";
import ArrowBackIosNewRoundedIcon from "@mui/icons-material/ArrowBackIosNewRounded";
import ArrowForwardIosRoundedIcon from "@mui/icons-material/ArrowForwardIosRounded";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import NewspaperOutlinedIcon from "@mui/icons-material/NewspaperOutlined";
import type { NewsItem } from "../../features/home/home-content";
import { HOME_APPROVED_CONTENT } from "../../features/home/home-content";
import { ScrollReveal } from "../common/ScrollReveal";
import { getNoticiaPath } from "../../features/noticias/noticia-content";

interface HomeNewsHeaderProps {
  onPrev: () => void;
  onNext: () => void;
}

/**
 * HomeNewsHeader
 * Cabeçalho e controles do carrossel com revelação independente.
 */
export const HomeNewsHeader: React.FC<HomeNewsHeaderProps> = ({ onPrev, onNext }) => {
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
              label="Atualizações & Notícias"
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
            Notícias & Novidades
          </Typography>
        </Box>

        {/* Controles de Navegação Circular com feedback de toque */}
        <Stack direction="row" spacing={1.5}>
          <IconButton
            onClick={onPrev}
            aria-label="Artigo anterior"
            sx={{
              width: 44,
              height: 44,
              minWidth: 44,
              minHeight: 44,
              border: "1px solid",
              borderColor: "#e2e8f0",
              bgcolor: "#ffffff",
              color: "text.primary",
              transition: "background-color 0.2s ease, border-color 0.2s ease, transform 0.15s ease",
              "&:hover": {
                bgcolor: "#f1f5f9",
                borderColor: "#cbd5e1",
                transform: "translateX(-2px)",
              },
              "&:focus-visible": {
                outline: "2px solid #1976d2",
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
            aria-label="Próximo artigo"
            sx={{
              width: 44,
              height: 44,
              minWidth: 44,
              minHeight: 44,
              border: "1px solid",
              borderColor: "#e2e8f0",
              bgcolor: "#ffffff",
              color: "text.primary",
              transition: "background-color 0.2s ease, border-color 0.2s ease, transform 0.15s ease",
              "&:hover": {
                bgcolor: "#f1f5f9",
                borderColor: "#cbd5e1",
                transform: "translateX(2px)",
              },
              "&:focus-visible": {
                outline: "2px solid #1976d2",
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
      </Stack>
    </ScrollReveal>
  );
};

interface HomeNewsCardProps {
  item: NewsItem;
}

/**
 * HomeNewsCard
 * Card individual de notícia com acabamento premium e overlay escuro.
 */
export const HomeNewsCard: React.FC<HomeNewsCardProps> = ({ item }) => {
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
        boxShadow: "0 8px 30px rgba(0, 0, 0, 0.08)",
        border: "1px solid",
        borderColor: "rgba(255, 255, 255, 0.15)",
        transition: "transform 0.3s ease, box-shadow 0.3s ease",
        "&:hover": {
          transform: "translateY(-5px)",
          boxShadow: "0 18px 42px rgba(0, 0, 0, 0.18)",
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
      <Box
        className="news-bg-image"
        component="img"
        src={item.image}
        alt={item.alt}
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
            "linear-gradient(180deg, rgba(8, 16, 26, 0.15) 0%, rgba(8, 16, 26, 0.35) 26%, rgba(8, 16, 26, 0.9) 42%, #08101a 55%, #08101a 100%)",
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
          size="small"
          sx={{
            bgcolor: "rgba(255, 255, 255, 0.22)",
            backdropFilter: "blur(8px)",
            color: "#ffffff",
            fontWeight: 600,
            fontSize: "0.75rem",
            borderRadius: 10,
            border: "1px solid rgba(255, 255, 255, 0.35)",
          }}
        />
        {item.date && (
          <Chip
            label={item.date}
            size="small"
            sx={{
              bgcolor: "rgba(10, 25, 47, 0.65)",
              backdropFilter: "blur(6px)",
              color: "#e2e8f0",
              fontWeight: 500,
              fontSize: "0.7rem",
              borderRadius: 10,
              border: "1px solid rgba(255, 255, 255, 0.18)",
            }}
          />
        )}
      </Box>

      {/* Conteúdo Inferior: Título, Resumo e "Ler Mais →" */}
      <Stack spacing={1.5} sx={{ position: "relative", zIndex: 2 }}>
        <Typography
          variant="h3"
          component="h3"
          sx={{
            fontSize: { xs: "1.15rem", sm: "1.25rem" },
            fontWeight: 700,
            color: "#ffffff",
            lineHeight: 1.35,
            textWrap: "balance",
          }}
        >
          {item.title}
        </Typography>

        <Typography
          variant="body2"
          sx={{
            color: "#cbd5e1",
            lineHeight: 1.5,
            display: "-webkit-box",
            WebkitLineClamp: 3,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
            textWrap: "pretty",
          }}
        >
          {item.excerpt}
        </Typography>

        {/* Chamada "Ler Mais →" em âmbar/dourado */}
        <Box sx={{ pt: 1 }}>
          <Button
            component={RouterLink}
            to={getNoticiaPath(item.id)}
            size="small"
            endIcon={<ArrowForwardRoundedIcon aria-hidden="true" sx={{ fontSize: 16 }} />}
            aria-label={`Ler mais sobre: ${item.title}`}
            sx={{
              p: 0,
              minHeight: 44,
              color: "#f59e0b",
              fontWeight: 700,
              fontSize: "0.9375rem",
              textTransform: "none",
              display: "inline-flex",
              alignItems: "center",
              "&:hover": {
                bgcolor: "transparent",
                color: "#fbbf24",
                textDecoration: "underline",
              },
              "&:focus-visible": {
                outline: "2px solid #f59e0b",
                outlineOffset: 4,
                borderRadius: 1,
              },
            }}
          >
            Ler Mais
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
            color: "#059669",
            textTransform: "none",
            minHeight: 48,
            px: 2,
            transition: "background-color 0.2s ease, transform 0.2s ease",
            "&:hover": {
              bgcolor: alpha("#059669", 0.06),
              textDecoration: "underline",
              transform: "translateY(-1px)",
            },
            "&:focus-visible": {
              outline: "2px solid #059669",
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

/**
 * HomeNews
 * Seção de Notícias com carrossel deslizante contínuo estilo Netflix.
 * Os cards deslizam horizontalmente em trilho único sem desmontar nem piscar.
 */
export const HomeNews: React.FC = () => {
  const { news } = HOME_APPROVED_CONTENT;
  const baseLength = news.length;

  // Triplica o array para suportar rolagem infinita e fluida nos dois sentidos
  const extendedNews = [...news, ...news, ...news];

  // Começa no bloco do meio
  const [currentIndex, setCurrentIndex] = useState(baseLength);
  const [isTransitioning, setIsTransitioning] = useState(true);
  const isAnimatingRef = useRef(false);
  const touchStartXRef = useRef<number | null>(null);

  const handlePrev = () => {
    if (isAnimatingRef.current) return;
    isAnimatingRef.current = true;
    setIsTransitioning(true);
    setCurrentIndex((prev) => prev - 1);
  };

  const handleNext = () => {
    if (isAnimatingRef.current) return;
    isAnimatingRef.current = true;
    setIsTransitioning(true);
    setCurrentIndex((prev) => prev + 1);
  };

  const handleTransitionEnd = (e: React.TransitionEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;

    isAnimatingRef.current = false;

    // Reset silencioso sem animação para manter o trilho sempre navegável
    if (currentIndex >= baseLength * 2) {
      setIsTransitioning(false);
      setCurrentIndex((prev) => prev - baseLength);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setIsTransitioning(true);
        });
      });
    } else if (currentIndex < baseLength) {
      setIsTransitioning(false);
      setCurrentIndex((prev) => prev + baseLength);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setIsTransitioning(true);
        });
      });
    }
  };

  // Trava de segurança para desbloquear cliques mesmo com abas inativas
  useEffect(() => {
    if (!isTransitioning) return;
    const timer = setTimeout(() => {
      isAnimatingRef.current = false;
    }, 550);
    return () => clearTimeout(timer);
  }, [currentIndex, isTransitioning]);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartXRef.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartXRef.current === null) return;
    const deltaX = e.changedTouches[0].clientX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (deltaX < -40) {
      handleNext();
    } else if (deltaX > 40) {
      handlePrev();
    }
  };

  return (
    <Box
      component="section"
      id="noticias"
      aria-labelledby="news-section-heading"
      sx={{
        py: { xs: 8, sm: 10, md: 12 },
        bgcolor: "#ffffff",
      }}
    >
      <Container maxWidth="lg">
        <HomeNewsHeader onPrev={handlePrev} onNext={handleNext} />

        {/* Janela de Visualização do Slider contínuo (estilo Netflix) */}
        <ScrollReveal variant="fadeUp" delay={0.1}>
          <Box
            sx={{
              overflow: "hidden",
              width: "100%",
              py: 1.5,
              mx: "auto",
              "--carousel-gap": { xs: "16px", sm: "20px", md: "24px" },
              "--cards-per-view": { xs: 1, sm: 2, md: 3 },
            }}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            {/* Trilho contínuo que desliza suavemente com transform horizontal */}
            <Box
              onTransitionEnd={handleTransitionEnd}
              sx={{
                display: "flex",
                gap: "var(--carousel-gap)",
                transform: `translateX(calc(-1 * ${currentIndex} * (100% + var(--carousel-gap)) / var(--cards-per-view)))`,
                transition: isTransitioning
                  ? "transform 0.48s cubic-bezier(0.25, 1, 0.5, 1)"
                  : "none",
                willChange: isTransitioning ? "transform" : "auto",
                "@media (prefers-reduced-motion: reduce)": {
                  transition: "none",
                },
              }}
            >
              {extendedNews.map((item, idx) => (
                <Box
                  key={`${item.id}-ext-${idx}`}
                  sx={{
                    flex: "0 0 calc((100% - (var(--cards-per-view) - 1) * var(--carousel-gap)) / var(--cards-per-view))",
                    maxWidth: "calc((100% - (var(--cards-per-view) - 1) * var(--carousel-gap)) / var(--cards-per-view))",
                    minWidth: 0,
                  }}
                >
                  <HomeNewsCard item={item} />
                </Box>
              ))}
            </Box>
          </Box>
        </ScrollReveal>

        {/* <HomeNewsCTA /> */}
      </Container>
    </Box>
  );
};

export default HomeNews;
