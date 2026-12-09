import * as React from "react";
import { Card, CardContent, CardActions, Typography, IconButton, Box, Chip } from "@mui/material";
import { Link as RouterLink } from "react-router-dom";
import FavoriteBorderIcon from "@mui/icons-material/FavoriteBorder";
import ShareIcon from "@mui/icons-material/Share";
import AdsClickIcon from "@mui/icons-material/AdsClick";
import TranslateRoundedIcon from "@mui/icons-material/TranslateRounded";
import { getLocalizedPath, type Locale } from "../i18n/locales";
import { getNoticiaPath } from "../features/noticias/noticia-content";
import { IDIOMA_CONTEUDO } from "../features/noticias/components/estilos-artigo";
import { useI18n } from "../i18n/useI18n";
import { ax, tint } from "../theme";

interface CardNoticiaV2Props {
  /** Slug da notícia na API; define o destino quando `href` não é informado. */
  slug?: string;
  titulo: string;
  descricao: string;
  data?: string;
  imagem?: string;
  alt?: string;
  tag?: string;
  href?: string; 
  onClick?: () => void;
  acoes?: React.ReactNode;
}

const CARD_LABELS: Readonly<Record<Locale, { readonly open: string; readonly favorite: string; readonly share: string; readonly noImage: string }>> = {
  "pt-BR": { open: "Abrir notícia", favorite: "Adicionar aos favoritos", share: "Compartilhar notícia", noImage: "Sem imagem" },
  en: { open: "Open article", favorite: "Add to favorites", share: "Share article", noImage: "No image" },
  "es-ES": { open: "Abrir noticia", favorite: "Añadir a favoritos", share: "Compartir noticia", noImage: "Sin imagen" },
};

const CARD_WIDTH = 345;
const CARD_HEIGHT = 420;
const IMG_HEIGHT = 180;

const CardNoticiaV2: React.FC<CardNoticiaV2Props> = ({
  slug,
  titulo,
  descricao,
  data,
  imagem,
  alt,
  tag,
  href,
  onClick,
  acoes,
}) => {
  const { locale, t } = useI18n();
  const labels = CARD_LABELS[locale];
  const to = href ?? (slug ? getNoticiaPath(slug) : undefined);
  const localizedTo = to ? getLocalizedPath(to, locale) : undefined;

  return (
    <Card
      component={localizedTo ? (RouterLink as React.ElementType) : "article"}
      to={localizedTo}
      onClick={onClick}
      aria-label={acoes ? titulo : `${labels.open}: ${titulo}`}
      sx={{
        width: CARD_WIDTH,
        maxWidth: "100%",
        height: acoes ? "auto" : CARD_HEIGHT,
        minHeight: CARD_HEIGHT,
        display: "flex",
        flexDirection: "column",
        textDecoration: "none",
        color: "inherit",
        overflow: "hidden",
        borderRadius: 2,
        cursor: localizedTo || onClick ? "pointer" : "default",
        position: "relative",
        transition: "transform .25s, box-shadow .25s",
        "&:hover": { transform: "translateY(-4px)", boxShadow: 6 },
        "&:hover .hover-hint, &:focus-visible .hover-hint": {
          opacity: 1,
          transform: "translateY(0)",
        },
        "&:focus-visible": { boxShadow: `0 0 0 3px ${tint(ax.accentSolid, 25)}` },
      }}
    >
      <Box sx={{ position: "relative", height: IMG_HEIGHT, overflow: "hidden", bgcolor: ax.bgAlt }}>
        {imagem ? (
          <Box
            component="img"
            src={imagem}
            alt={alt ?? titulo}
            lang={IDIOMA_CONTEUDO}
            loading="lazy"
            sx={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              transition: "transform .35s ease",
              "&:hover": { transform: "scale(1.04)" },
            }}
          />
        ) : (
          <Box sx={{ width: "100%", height: "100%", display: "grid", placeItems: "center", color: "text.secondary" }}>
            <Typography variant="caption">{labels.noImage}</Typography>
          </Box>
        )}

        {tag && (
          <Chip
            label={tag}
            lang={IDIOMA_CONTEUDO}
            size="small"
            sx={{
              position: "absolute",
              top: 8,
              left: 8,
              bgcolor: tint(ax.inverseBg, 72),
              color: ax.inverseText,
              backdropFilter: "blur(2px)",
            }}
          />
        )}

        {locale !== IDIOMA_CONTEUDO && (
          <Chip
            icon={<TranslateRoundedIcon aria-hidden="true" sx={{ fontSize: "0.9rem !important" }} />}
            label={t("news.contentInPortuguese")}
            size="small"
            sx={{
              position: "absolute",
              bottom: 8,
              left: 8,
              bgcolor: tint(ax.inverseBg, 72),
              color: ax.inverseText,
              backdropFilter: "blur(2px)",
              "& .MuiChip-icon": { color: "inherit" },
            }}
          />
        )}
      </Box>

      <CardContent sx={{ flexGrow: 1, py: 1.5 }}>
        <Typography
          variant="subtitle1"
          lang={IDIOMA_CONTEUDO}
          sx={{
            fontWeight: 700,
            display: "-webkit-box",
            WebkitLineClamp: 2,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
          }}
        >
          {titulo}
        </Typography>
        {data && (
          <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 0.5 }}>
            {data}
          </Typography>
        )}
        <Typography
          variant="body2"
          color="text.secondary"
          lang={IDIOMA_CONTEUDO}
          sx={{
            mt: 1,
            display: "-webkit-box",
            WebkitLineClamp: 4,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
          }}
        >
          {descricao}
        </Typography>
      </CardContent>

      <CardActions sx={{ px: 1, py: 1, mt: "auto", flexWrap: "wrap" }}>
        {acoes ?? <>
        <IconButton size="small" aria-label={labels.favorite}>
          <FavoriteBorderIcon fontSize="small" />
        </IconButton>
        <IconButton size="small" aria-label={labels.share}>
          <ShareIcon fontSize="small" />
        </IconButton>
        </>}
      </CardActions>

      <Box
        className="hover-hint"
        sx={{
          position: "absolute",
          right: 8,
          bottom: 8,
          width: 28,
          height: 28,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          borderRadius: "50%",
          bgcolor: tint(ax.inverseBg, 64),
           color: ax.inverseText,
           opacity: 0,
           transform: "translateY(4px)",
           transition: "opacity .2s ease, transform .2s ease",
           pointerEvents: "none",
         }}
        aria-hidden
      >
        <AdsClickIcon sx={{ fontSize: 18 }} />
      </Box>
    </Card>
  );
};

export default CardNoticiaV2;
