import * as React from "react";
import { Card, CardContent, CardActions, Typography, IconButton, Box, Chip } from "@mui/material";
import { Link as RouterLink } from "react-router-dom";
import FavoriteBorderIcon from "@mui/icons-material/FavoriteBorder";
import ShareIcon from "@mui/icons-material/Share";
import AdsClickIcon from "@mui/icons-material/AdsClick";

interface CardNoticiaV2Props {
  titulo: string;
  descricao: string;
  data?: string;
  imagem?: string;
  tag?: string;
  href?: string; 
  onClick?: () => void;
}

const CARD_WIDTH = 345;
const CARD_HEIGHT = 420;
const IMG_HEIGHT = 180;

const CardNoticiaV2: React.FC<CardNoticiaV2Props> = ({
  titulo,
  descricao,
  data,
  imagem,
  tag,
}) => {
  const slug = React.useMemo(
    () =>
      titulo
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, ""),
    [titulo]
  );
  const to = `/noticia/${slug}`;

  return (
    <Card
      component={RouterLink as any}
      to={to}
      aria-label={`Abrir notícia: ${titulo}`}
      sx={{
        width: CARD_WIDTH,
        height: CARD_HEIGHT,
        display: "flex",
        flexDirection: "column",
        textDecoration: "none",
        color: "inherit",
        overflow: "hidden",
        borderRadius: 2,
        cursor: "pointer",
        position: "relative",
        transition: "transform .25s, box-shadow .25s",
        "&:hover": { transform: "translateY(-4px)", boxShadow: 6 },
        "&:hover .hover-hint, &:focus-visible .hover-hint": {
          opacity: 1,
          transform: "translateY(0)",
        },
        "&:focus-visible": { boxShadow: "0 0 0 3px rgba(25,118,210,.25)" },
      }}
    >
      <Box sx={{ position: "relative", height: IMG_HEIGHT, overflow: "hidden", bgcolor: "#f2f4f7" }}>
        {imagem ? (
          <Box
            component="img"
            src={imagem}
            alt={titulo}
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
            <Typography variant="caption">Sem imagem</Typography>
          </Box>
        )}

        {tag && (
          <Chip
            label={tag}
            size="small"
            sx={{
              position: "absolute",
              top: 8,
              left: 8,
              bgcolor: "rgba(0,0,0,0.72)",
              color: "#fff",
              backdropFilter: "blur(2px)",
            }}
          />
        )}
      </Box>

      <CardContent sx={{ flexGrow: 1, py: 1.5 }}>
        <Typography
          variant="subtitle1"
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

      {/* Ações */}
      <CardActions sx={{ px: 1, py: 1, mt: "auto" }}>
        <IconButton size="small" aria-label="favoritar">
          <FavoriteBorderIcon fontSize="small" />
        </IconButton>
        <IconButton size="small" aria-label="compartilhar">
          <ShareIcon fontSize="small" />
        </IconButton>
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
          bgcolor: "rgba(0,0,0,0.64)",
           color: "#fff",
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