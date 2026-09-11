import React from "react";
import { Box } from "@mui/material";
import { TechnologyHero } from "../features/tecnologia-nofire/TechnologyHero";
import { BenefitsSection } from "../features/tecnologia-nofire/BenefitsSection";
import { ApplicationsSection } from "../features/tecnologia-nofire/ApplicationsSection";
import { HowItWorksSection } from "../features/tecnologia-nofire/HowItWorksSection";
import { TechnologyCtas } from "../features/tecnologia-nofire/TechnologyCtas";

/**
 * TecnologiaNoFire
 * Página temática oficial da Tecnologia Exclusiva NoFire conforme Spec 004.
 *
 * Apresenta a tese nanotecnológica dividida em três categorias claramente distintas:
 * 1. Benefícios (BenefitsSection)
 * 2. Aplicações (ApplicationsSection)
 * 3. Como funciona (HowItWorksSection)
 *
 * E conclui com CTAs de aprofundamento (TechnologyCtas) para Resultados em Campo e Contato.
 * Atende a AC-001 até AC-006.
 */
const TecnologiaNoFire: React.FC = () => {
  return (
    <Box component="div" sx={{ width: "100%", overflowX: "hidden" }}>
      <TechnologyHero />

      {/* 1. Benefícios */}
      <BenefitsSection />

      {/* 2. Aplicações */}
      <ApplicationsSection />

      {/* 3. Como Funciona */}
      <HowItWorksSection />

      {/* Encaminhamentos e CTAs */}
      <TechnologyCtas />
    </Box>
  );
};

export default TecnologiaNoFire;
