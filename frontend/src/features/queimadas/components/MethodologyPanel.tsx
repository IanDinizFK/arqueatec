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
import { useQueimadasI18n } from "../queimadas-i18n";
import { ax } from "../../../theme";

export interface MethodologyPanelProps {
  readonly painel?: PainelQueimadasResponse;
}

export const MethodologyPanel: React.FC<MethodologyPanelProps> = () => {
  const { qt } = useQueimadasI18n();

  return (
    <Box
      component="section"
      aria-label={qt("methodologyAriaLabel", "fires.methodology")}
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
              {qt("methodologySectionTitle", "fires.methodology")}
            </Typography>
            <Typography variant="body2" sx={{ color: QUEIMADAS_TOKENS.colors.textSecondary }}>
              {qt("methodologySectionSubtitle", "fires.methodology")}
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
                <Typography sx={{ fontWeight: 600 }}>{qt("methodologySourcesHeading", "fires.methodology")}</Typography>
              </Box>
            </AccordionSummary>
            <AccordionDetails>
              <Typography variant="body2" sx={{ color: QUEIMADAS_TOKENS.colors.textSecondary, mb: 1.5, lineHeight: 1.6 }}>
                {qt("methodologySourcesLead", "fires.methodology")}
              </Typography>
              <Box component="ul" sx={{ color: QUEIMADAS_TOKENS.colors.textSecondary, pl: 3, m: 0 }}>
                <Typography component="li" variant="body2" sx={{ mb: 1 }}>
                  <strong>{qt("methodologyInpeTitle", "fires.methodology")}</strong> {qt("methodologyInpeDesc", "fires.methodology")}
                </Typography>
                <Typography component="li" variant="body2" sx={{ mb: 1 }}>
                  <strong>{qt("methodologyMapbiomasTitle", "fires.methodology")}</strong> {qt("methodologyMapbiomasDesc", "fires.methodology")}
                </Typography>
                <Typography component="li" variant="body2" sx={{ mb: 1 }}>
                  <strong>{qt("methodologyIbgeTitle", "fires.methodology")}</strong> {qt("methodologyIbgeDesc", "fires.methodology")}
                </Typography>
                <Typography component="li" variant="body2" sx={{ mb: 1 }}>
                  <strong>{qt("methodologyMaplibreTitle", "fires.methodology")}</strong> {qt("methodologyMaplibreDesc", "fires.methodology")}
                </Typography>
                <Typography component="li" variant="body2">
                  <strong>{qt("methodologyPlatformTitle", "fires.methodology")}</strong> {qt("methodologyPlatformDesc", "fires.methodology")}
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
                <Typography sx={{ fontWeight: 600 }}>{qt("methodologyDedupHeading", "fires.methodology")}</Typography>
              </Box>
            </AccordionSummary>
            <AccordionDetails>
              <Typography variant="body2" sx={{ color: QUEIMADAS_TOKENS.colors.textSecondary, lineHeight: 1.6 }}>
                {qt("methodologyDedupP1", "fires.methodology")}
              </Typography>
              <Typography variant="body2" sx={{ color: QUEIMADAS_TOKENS.colors.textSecondary, mt: 1, lineHeight: 1.6 }}>
                {qt("methodologyDedupP2", "fires.methodology")}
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
                <VerifiedUserRoundedIcon sx={{ fontSize: 20, color: ax.accentText }} />
                <Typography sx={{ fontWeight: 600 }}>{qt("methodologyLegalHeading", "fires.methodology")}</Typography>
              </Box>
            </AccordionSummary>
            <AccordionDetails>
              <Typography variant="body2" sx={{ color: QUEIMADAS_TOKENS.colors.textSecondary, lineHeight: 1.6 }}>
                {qt("methodologyLegalP1", "fires.methodology")}
              </Typography>
              <Typography variant="body2" sx={{ color: QUEIMADAS_TOKENS.colors.textSecondary, mt: 1, lineHeight: 1.6 }}>
                {qt("methodologyLegalP2", "fires.methodology")}
              </Typography>
            </AccordionDetails>
          </Accordion>
        </Box>
      </Box>
    </Box>
  );
};
