import React from "react";
import { Box } from "@mui/material";
import { HomeHero } from "../components/home/HomeHero";
import { HomeBenefits } from "../components/home/HomeBenefits";
import { HomeCertifications } from "../components/home/HomeCertifications";
import { HomeHowItWorks } from "../components/home/HomeHowItWorks";
import { HomePartners } from "../components/home/HomePartners";
import { HomeNews } from "../components/home/HomeNews";
import { HomeDeepLinks } from "../components/home/HomeDeepLinks";

/**
 * Home
 * Página inicial institucional da Arqueatec reestruturada como síntese completa de todas as seções,
 * inspirada no modelo de agritechs e nanotecnologia de ponta.
 *
 * 1. Apresentação: Hero com contexto de queimadas no Brasil, tese NoFire e métricas de impacto (+20M ha, -61%, -63%, 24h).
 * 2. Benefícios: 6 pilares de vantagens operacionais e ecológicas.
 * 3. Certificações: Validações técnicas, ecotoxicológicas e respaldo científico (UFPE, FACEPE, CONFAP, Classe A).
 * 4. Como Funciona: Mecanismo de ação em 3 etapas de retardamento nanotecnológico.
 * 5. Parceiros: Ecossistema acadêmico, institucional e internacional.
 * 6. Notícias & Novidades: Cards com fotos de fundo, overlay gradiente e links diretos (referência visual do usuário).
 * 7. Encaminhamento & Conexão: Acesso a resultados em campo e canal institucional de contato.
 */
const Home: React.FC = () => {
  return (
    <Box component="div" sx={{ width: "100%", overflowX: "hidden" }}>
      {/* 1. Apresentação com Focos de Incêndio / Hectares Queimados no Brasil */}
      <HomeHero />

      {/* 2. Benefícios da Nanotecnologia NoFire */}
      <HomeBenefits />

      {/* 3. Certificações & Validações Técnicas */}
      <HomeCertifications />

      {/* 4. Como Funciona o NoFire */}
      <HomeHowItWorks />

      {/* 5. Parceiros & Ecossistema de Inovação */}
      <HomePartners />

      {/* 6. Notícias & Novidades (Visual fiel ao anexo) */}
      <HomeNews />

      {/* 7. Destaques de Campo & Conexão Institucional */}
      <HomeDeepLinks />
    </Box>
  );
};

export default Home;
