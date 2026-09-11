import React from "react";
import { Box, Typography } from "@mui/material";
import Grid from "@mui/material/GridLegacy";
import CardNoticiaV2 from "./CardNoticiaV2";
import useReveal from "../hooks/useReveal";

const noticias = [
  
  { id: 1, titulo: "NoFire Conquista Certificação NBR 17044/2022", descricao: "NoFire conquista certificação NBR 17044/2022, garantindo a qualidade e segurança de seus produtos.", imagem: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTr_YZ720g59_3xSg1tZKwS20B6ftkDhVpJYw&s" },
  { id: 2, titulo: "NoFire Conquista Certificação NBR 17044/2022", descricao: "NoFire conquista certificação NBR 17044/2022, garantindo a qualidade e segurança de seus produtos.", imagem: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTr_YZ720g59_3xSg1tZKwS20B6ftkDhVpJYw&s" },
  { id: 3, titulo: "NoFire Conquista Certificação NBR 17044/2022", descricao: "NoFire conquista certificação NBR 17044/2022, garantindo a qualidade e segurança de seus produtos.", imagem: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTr_YZ720g59_3xSg1tZKwS20B6ftkDhVpJYw&s" },
  { id: 4, titulo: "NoFire Conquista Certificação NBR 17044/2022", descricao: "NoFire conquista certificação NBR 17044/2022, garantindo a qualidade e segurança de seus produtos.", imagem: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTr_YZ720g59_3xSg1tZKwS20B6ftkDhVpJYw&s" },
  { id: 5, titulo: "NoFire Conquista Certificação NBR 17044/2022", descricao: "NoFire conquista certificação NBR 17044/2022, garantindo a qualidade e segurança de seus produtos.", imagem: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTr_YZ720g59_3xSg1tZKwS20B6ftkDhVpJYw&s" },
  { id: 6, titulo: "NoFire Conquista Certificação NBR 17044/2022", descricao: "NoFire conquista certificação NBR 17044/2022, garantindo a qualidade e segurança de seus produtos.", imagem: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTr_YZ720g59_3xSg1tZKwS20B6ftkDhVpJYw&s" },
];

const SecaoNoticias: React.FC = () => {
  const { ref, isVisible } = useReveal<HTMLDivElement>({ threshold: 0.2 });

  return (
    <Box
      ref={ref}
      sx={{
        mt: 6,
        textAlign: "center",
        opacity: isVisible ? 1 : 0,
        transform: isVisible ? "translateX(0)" : "translateX(-60px)",
        transition: "opacity 0.85s ease, transform 0.85s ease",
      }}
    >
      <Typography
        variant="h3"
        sx={{
          display: "block",
          fontWeight: 800,
          letterSpacing: 1.2,
          color: "#86cbd0",
        }}
      >
        ARQUEATEC EM TODA PARTE
      </Typography>

      <Typography variant="h6" sx={{ fontWeight: 700, mt: 0.5 }}>
        Fique por dentro das novidades
      </Typography>

      <Typography variant="body1" color="text.secondary" sx={{ mt: 1.5, mb: 3 }}>
        Atualizações, cases e insights sobre nossas soluções.
      </Typography>

      <Grid container spacing={3} justifyContent="center">
        {noticias.map((n) => (
          <Grid
            item
            key={n.id}
            xs={12}
            sm={6}
            md={4}
            sx={{ display: "flex", justifyContent: "center" }}
          >
            <CardNoticiaV2
              titulo={n.titulo}
              descricao={n.descricao}
              imagem={n.imagem}
              data={"29 de Março de 2023"}
            />
          </Grid>
        ))}
      </Grid>
    </Box>
  );
};

export default SecaoNoticias;
