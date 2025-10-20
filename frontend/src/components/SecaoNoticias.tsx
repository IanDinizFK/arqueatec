import React from "react";
import { Box, Typography, Grid } from "@mui/material";
import CardNoticia from "./CardNoticia";
import CardNoticiaV2 from "./CardNoticiaV2";

const noticias = [
  { id: 1, titulo: "NoFire Conquista Certificação NBR 17044/2022", descricao: "NoFire conquista certificação NBR 17044/2022, garantindo a qualidade e segurança de seus produtos.", imagem: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTWrXZP4d41rtKRRBSTCiHcinAyMAH_HWdpQw&s" },
  { id: 2, titulo: "Startup cresce 200%", descricao: "Dobrou o número de usuários em 6 meses.", imagem: "https://source.unsplash.com/random/400x200?business" },
  { id: 3, titulo: "Integração com MUI", descricao: "Estamos usando Material UI para componentes modernos e responsivos.", imagem: "https://source.unsplash.com/random/400x200?design" },
  { id: 4, titulo: "Nova interface lançada", descricao: "A interface agora é mais intuitiva e rápida.", imagem: "https://source.unsplash.com/random/400x200?ui" },
  { id: 5, titulo: "Expansão internacional", descricao: "Estamos chegando em novos mercados na América Latina.", imagem: "https://source.unsplash.com/random/400x200?global" },
  { id: 6, titulo: "Parceria estratégica", descricao: "Firmamos parceria com grandes players do setor.", imagem: "https://source.unsplash.com/random/400x200?partnership" },
];

const SecaoNoticias: React.FC = () => {
  return (
    <Box sx={{ mt: 6, textAlign: "center" }}>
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
            md={3}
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
