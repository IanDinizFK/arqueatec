import * as React from "react";
import Card from "@mui/material/Card";
import CardHeader from "@mui/material/CardHeader";
import CardMedia from "@mui/material/CardMedia";
import CardContent from "@mui/material/CardContent";
import CardActions from "@mui/material/CardActions";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";
import FavoriteIcon from "@mui/icons-material/Favorite";
import ShareIcon from "@mui/icons-material/Share";
import { useI18n } from "../i18n/useI18n";
import type { Locale } from "../i18n/locales";

interface CardNoticiaProps {
  titulo: string;
  descricao: string;
  data: string;
  imagem?: string;
}

const CARD_LABELS: Readonly<Record<Locale, { readonly favorite: string; readonly share: string }>> = {
  "pt-BR": { favorite: "Adicionar aos favoritos", share: "Compartilhar notícia" },
  en: { favorite: "Add to favorites", share: "Share article" },
  "es-ES": { favorite: "Añadir a favoritos", share: "Compartir noticia" },
};

const CARD_WIDTH = 345;
const CARD_HEIGHT = 420; 
const IMG_HEIGHT = 180;  

const CardNoticia: React.FC<CardNoticiaProps> = ({ titulo, descricao, data, imagem }) => {
  const { locale } = useI18n();
  const labels = CARD_LABELS[locale];
  return (
    <Card
      sx={{
        width: CARD_WIDTH,
        height: CARD_HEIGHT,
        display: "flex",
        flexDirection: "column",
        transition: "transform 0.3s, box-shadow 0.3s",
        "&:hover": { transform: "translateY(-5px)", boxShadow: 6 },
      }}
    >
      <CardHeader
        title={titulo}
        subheader={data}
        sx={{
          pb: 0.5,
          minHeight: 70, 
          "& .MuiCardHeader-title": {
            fontSize: 16,
            fontWeight: 600,
            display: "-webkit-box",
            WebkitLineClamp: 2,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
          },
          "& .MuiCardHeader-subheader": { fontSize: 12, color: "text.secondary" },
        }}
      />

      {imagem && (
        <CardMedia
          component="img"
          height={IMG_HEIGHT}
          image={imagem}
          alt={titulo}
          sx={{ objectFit: "cover" }}
        />
      )}

      <CardContent sx={{ flexGrow: 1, pt: 1 }}>
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{
            display: "-webkit-box",
            WebkitLineClamp: 4, // quantidade de linhas visíveis na descrição
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
          }}
        >
          {descricao}
        </Typography>
      </CardContent>

      <CardActions disableSpacing sx={{ mt: "auto" }}>
        <IconButton aria-label={labels.favorite}>
          <FavoriteIcon />
        </IconButton>
        <IconButton aria-label={labels.share}>
          <ShareIcon />
        </IconButton>
      </CardActions>
    </Card>
  );
};

export default CardNoticia;
