import React from "react";
import Box from "@mui/material/Box";
import Accordion from "@mui/material/Accordion";
import AccordionSummary from "@mui/material/AccordionSummary";
import AccordionDetails from "@mui/material/AccordionDetails";
import Typography from "@mui/material/Typography";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import MenuBookRoundedIcon from "@mui/icons-material/MenuBookRounded";
import VerifiedUserRoundedIcon from "@mui/icons-material/VerifiedUserRounded";
import PublicRoundedIcon from "@mui/icons-material/PublicRounded";
import BiotechRoundedIcon from "@mui/icons-material/BiotechRounded";
import type { PainelQueimadasResponse } from "../model/queimadas";
import { QUEIMADAS_TOKENS, queimadasStyles } from "../queimadas.styles";

export interface MethodologyPanelProps {
  readonly painel?: PainelQueimadasResponse;
}

export const MethodologyPanel: React.FC<MethodologyPanelProps> = () => {
  return (
    <Box
      component="section"
      aria-label="Painel Metodológico e Atribuições Institucionais"
      sx={{ mb: 6 }}
    >
      <Box sx={{ ...queimadasStyles.card, p: { xs: 2.5, md: 3.5 } }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, mb: 3 }}>
          <MenuBookRoundedIcon sx={{ fontSize: 26, color: QUEIMADAS_TOKENS.colors.accentAmber }} />
          <Box>
            <Typography
              variant="h6"
              component="h2"
              sx={{ fontWeight: 700, color: QUEIMADAS_TOKENS.colors.textPrimary }}
            >
              Metodologia, Fontes de Dados e Atribuições Oficiais
            </Typography>
            <Typography variant="body2" sx={{ color: QUEIMADAS_TOKENS.colors.textSecondary }}>
              Transparência científica sobre coleta, deduplicação e competências legais (AC-005, AC-007)
            </Typography>
          </Box>
        </Box>

        <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
          {/* Item 1: Fontes Governamentais Oficiais */}
          <Accordion
            defaultExpanded
            sx={{
              backgroundColor: QUEIMADAS_TOKENS.colors.surfaceElevated,
              border: `1px solid ${QUEIMADAS_TOKENS.colors.borderSubtle}`,
              color: QUEIMADAS_TOKENS.colors.textPrimary,
              borderRadius: "8px !important",
              "&:before": { display: "none" },
            }}
          >
            <AccordionSummary
              expandIcon={<ExpandMoreIcon sx={{ color: QUEIMADAS_TOKENS.colors.textSecondary }} />}
            >
              <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                <PublicRoundedIcon sx={{ fontSize: 20, color: QUEIMADAS_TOKENS.colors.accentCyan }} />
                <Typography sx={{ fontWeight: 600 }}>1. Fontes de Dados Oficiais Integradas</Typography>
              </Box>
            </AccordionSummary>
            <AccordionDetails>
              <Typography variant="body2" sx={{ color: QUEIMADAS_TOKENS.colors.textSecondary, mb: 1.5, lineHeight: 1.6 }}>
                Os dados disponibilizados nesta plataforma pública são provenientes exclusivamente de entidades científicas e órgãos oficiais do Estado brasileiro:
              </Typography>
              <Box component="ul" sx={{ color: QUEIMADAS_TOKENS.colors.textSecondary, pl: 3, m: 0 }}>
                <Typography component="li" variant="body2" sx={{ mb: 1 }}>
                  <strong>INPE (Instituto Nacional de Pesquisas Espaciais):</strong> Programa Queimadas / BDQueimadas, consolidando detecções termais dos satélites de referência (Aqua, Terra, NOAA-20 e GOES-16).
                </Typography>
                <Typography component="li" variant="body2" sx={{ mb: 1 }}>
                  <strong>MapBiomas (Consórcio MapBiomas Fogo):</strong> Monitor do Fogo, fornecendo estimativas de área cicatrizada de queima (hectares) e cobertura do solo por processamento multiespectral mensal.
                </Typography>
                <Typography component="li" variant="body2" sx={{ mb: 1 }}>
                  <strong>IBGE (Instituto Brasileiro de Geografia e Estatística):</strong> Malhas territoriais municipais e estaduais do Censo e divisões geopolíticas do Brasil (Malha Oficial 2024).
                </Typography>
                <Typography component="li" variant="body2" sx={{ mb: 1 }}>
                  <strong>MapLibre GL:</strong> Biblioteca de código aberto para renderização cartográfica vetorial interativa de alto desempenho (Licença BSD-3-Clause).
                </Typography>
                <Typography component="li" variant="body2">
                  <strong>queimadasR:</strong> Especificação e pipeline analítico de integração, normalização e visualização de dados geoespaciais abertos da Arqueatec.
                </Typography>
              </Box>
            </AccordionDetails>
          </Accordion>

          {/* Item 2: Algoritmo de Deduplicação Espaço-Temporal */}
          <Accordion
            sx={{
              backgroundColor: QUEIMADAS_TOKENS.colors.surfaceElevated,
              border: `1px solid ${QUEIMADAS_TOKENS.colors.borderSubtle}`,
              color: QUEIMADAS_TOKENS.colors.textPrimary,
              borderRadius: "8px !important",
              "&:before": { display: "none" },
            }}
          >
            <AccordionSummary
              expandIcon={<ExpandMoreIcon sx={{ color: QUEIMADAS_TOKENS.colors.textSecondary }} />}
            >
              <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                <BiotechRoundedIcon sx={{ fontSize: 20, color: QUEIMADAS_TOKENS.colors.accentAmber }} />
                <Typography sx={{ fontWeight: 600 }}>2. Consolidação e Deduplicação Espaço-Temporal</Typography>
              </Box>
            </AccordionSummary>
            <AccordionDetails>
              <Typography variant="body2" sx={{ color: QUEIMADAS_TOKENS.colors.textSecondary, lineHeight: 1.6 }}>
                O pipeline elimina primeiro identificadores de origem repetidos. Quando o identificador não existe, aplica a regra <strong>dedup-v1-exata</strong>, considerando duplicados somente os registros com município, coordenadas e instante exatamente iguais. Focos próximos no espaço ou no tempo permanecem distintos.
              </Typography>
              <Typography variant="body2" sx={{ color: QUEIMADAS_TOKENS.colors.textSecondary, mt: 1, lineHeight: 1.6 }}>
                <strong>Distinção técnica fundamental:</strong> Focos de calor são anomalias termais de superfície detectadas por sensores de infravermelho orbital. <em>Um foco de calor não equivale a um incêndio florestal individualizado</em> e não deve ser confundido com a área total calcinada.
              </Typography>
            </AccordionDetails>
          </Accordion>

          {/* Item 3: Competências Legais e Isenção Institucional */}
          <Accordion
            sx={{
              backgroundColor: QUEIMADAS_TOKENS.colors.surfaceElevated,
              border: `1px solid ${QUEIMADAS_TOKENS.colors.borderSubtle}`,
              color: QUEIMADAS_TOKENS.colors.textPrimary,
              borderRadius: "8px !important",
              "&:before": { display: "none" },
            }}
          >
            <AccordionSummary
              expandIcon={<ExpandMoreIcon sx={{ color: QUEIMADAS_TOKENS.colors.textSecondary }} />}
            >
              <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                <VerifiedUserRoundedIcon sx={{ fontSize: 20, color: "#10B981" }} />
                <Typography sx={{ fontWeight: 600 }}>3. Competências Legais e Finalidade Pública</Typography>
              </Box>
            </AccordionSummary>
            <AccordionDetails>
              <Typography variant="body2" sx={{ color: QUEIMADAS_TOKENS.colors.textSecondary, lineHeight: 1.6 }}>
                As ações de combate direto a incêndios florestais, fiscalização, aplicação de autuações e medidas sancionatórias ambientais são prerrogativas exclusivas dos órgãos públicos de proteção (Corpos de Bombeiros Militares, ICMBio, IBAMA e Defesas Civis).
              </Typography>
              <Typography variant="body2" sx={{ color: QUEIMADAS_TOKENS.colors.textSecondary, mt: 1, lineHeight: 1.6 }}>
                Este painel tem finalidade exclusiva de consulta pública, pesquisa e transparência de dados abertos. Os dados não alegam nem atestam eficácia comercial da tecnologia NoFire ou de qualquer solução antichamas, mantendo estrita neutralidade científica e conformidade com a Constituição Federal e legislação ambiental vigente.
              </Typography>
            </AccordionDetails>
          </Accordion>
        </Box>
      </Box>
    </Box>
  );
};
