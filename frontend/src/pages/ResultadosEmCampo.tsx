import React from "react";
import { Box, Chip, Container, Stack, Typography, alpha } from "@mui/material";
import AssessmentOutlinedIcon from "@mui/icons-material/AssessmentOutlined";
import {
  APPROVED_FIELD_RECORDS,
  FIELD_PAGE_INTRO,
} from "../features/resultados-em-campo/field-records";
import { FieldRecordCard } from "../features/resultados-em-campo/FieldRecordCard";
import { FieldResultsFallback } from "../features/resultados-em-campo/FieldResultsFallback";
import { FieldResultsCta } from "../features/resultados-em-campo/FieldResultsCta";

/**
 * ResultadosEmCampo
 * Página oficial de evidências, protocolos e resultados em campo da Arqueatec conforme Spec 005.
 *
 * Apresenta registros técnicos aprovados, distinguindo:
 * - Demonstrações controladas
 * - Testes padronizados
 * - Resultados comunicados
 *
 * Cada registro expõe cenário, método e limitações antes do resultado comunicado.
 * Na ausência de mídia aprovada (como a filmagem em canavial ainda em análise técnica),
 * exibe estado editorial seguro sem players vazios ou VIDEO_ID.
 *
 * Atende a AC-001 até AC-006.
 */
const ResultadosEmCampo: React.FC = () => {
  const { intro } = { intro: FIELD_PAGE_INTRO };
  const records = APPROVED_FIELD_RECORDS;

  return (
    <Box component="div" sx={{ width: "100%", overflowX: "hidden" }}>
      {/* Bloco de Introdução Institucional */}
      <Box
        component="section"
        aria-labelledby="field-intro-heading"
        sx={{
          bgcolor: "#0a192f", // Deep Navy
          color: "#ffffff",
          pt: { xs: 8, sm: 10, md: 12 },
          pb: { xs: 8, sm: 10, md: 12 },
          borderBottom: "1px solid",
          borderColor: alpha("#ffffff", 0.08),
          position: "relative",
          overflow: "hidden",
        }}
      >
        <Box
          aria-hidden="true"
          sx={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            opacity: 0.12,
            background:
              "radial-gradient(ellipse 60% 50% at 50% -10%, #059669 0%, transparent 70%)",
            pointerEvents: "none",
          }}
        />

        <Container maxWidth="lg" sx={{ position: "relative", zIndex: 1 }}>
          <Stack spacing={3} sx={{ maxWidth: "840px" }} alignItems="flex-start">
            <Chip
              icon={<AssessmentOutlinedIcon aria-hidden="true" sx={{ fontSize: "1.1rem !important" }} />}
              label={intro.badge}
              size="medium"
              sx={{
                bgcolor: alpha("#ffffff", 0.08),
                color: "#34d399", // Emerald 400
                border: "1px solid",
                borderColor: alpha("#34d399", 0.3),
                fontWeight: 600,
                fontSize: "0.8125rem",
              }}
            />

            <Typography
              variant="caption"
              component="span"
              sx={{
                fontWeight: 700,
                letterSpacing: "0.08em",
                textTransform: "uppercase",
                color: "#94a3b8",
              }}
            >
              {intro.eyebrow}
            </Typography>

            <Typography
              component="h1"
              id="field-intro-heading"
              variant="h1"
              sx={{
                fontSize: { xs: "2rem", sm: "2.75rem", md: "3.25rem" },
                fontWeight: 800,
                color: "#ffffff",
                letterSpacing: "-0.02em",
                lineHeight: { xs: 1.2, md: 1.15 },
                textWrap: "balance",
              }}
            >
              {intro.title}
            </Typography>

            {intro.subtitle && (
              <Typography
                variant="subtitle1"
                component="p"
                sx={{
                  fontSize: { xs: "1.15rem", sm: "1.35rem" },
                  fontWeight: 600,
                  color: "#34d399",
                  lineHeight: 1.3,
                  textWrap: "balance",
                  mt: "-8px !important",
                }}
              >
                {intro.subtitle}
              </Typography>
            )}

            <Typography
              variant="body1"
              sx={{
                color: "#cbd5e1",
                fontSize: { xs: "1.05rem", sm: "1.15rem" },
                lineHeight: 1.6,
                maxWidth: "760px",
                textWrap: "pretty",
              }}
            >
              {intro.description}
            </Typography>
          </Stack>
        </Container>
      </Box>

      {/* Seção Principal de Registros de Campo */}
      <Box
        component="section"
        aria-labelledby="field-records-section-heading"
        sx={{
          py: { xs: 8, md: 11 },
          bgcolor: "#f8fafc",
          borderBottom: "1px solid",
          borderColor: "divider",
        }}
      >
        <Container maxWidth="lg">
          <Stack spacing={2} sx={{ maxWidth: "760px", mb: { xs: 5, md: 7 } }}>
            <Typography
              variant="caption"
              component="span"
              sx={{
                fontWeight: 700,
                letterSpacing: "0.08em",
                textTransform: "uppercase",
                color: "primary.main",
              }}
            >
              Comprovação Experimental
            </Typography>

            <Typography
              variant="h2"
              id="field-records-section-heading"
              sx={{
                fontSize: { xs: "1.75rem", sm: "2.25rem", md: "2.5rem" },
                fontWeight: 700,
                color: "text.primary",
                letterSpacing: "-0.01em",
                lineHeight: 1.25,
                textWrap: "balance",
              }}
            >
              Protocolos de Campo Autorizados
            </Typography>

            <Typography
              variant="body1"
              sx={{
                fontSize: { xs: "1rem", sm: "1.125rem" },
                color: "text.secondary",
                lineHeight: 1.6,
                textWrap: "pretty",
              }}
            >
              Cada ensaio é divulgado com parâmetros metodológicos explícitos, garantindo que
              a barreira nanotecnológica seja avaliada dentro de seus limites operacionais reais.
            </Typography>
          </Stack>

          {/* Lista de Registros ou Fallback */}
          {records.length > 0 ? (
            <Stack spacing={5}>
              {records.map((record) => (
                <FieldRecordCard key={record.id} record={record} />
              ))}

              {/* Bloco de aviso sobre novos registros e materiais audiovisuais em homologação */}
              <FieldResultsFallback
                eyebrow="Homologação Editorial em Andamento"
                title="Registros Audiovisuais em Validação Técnica"
                description="Novas demonstrações em campo (incluindo gravações de aceiro em canavial sob estresse térmico) e dados instrumentados de termografia estão em fase de homologação técnica pela equipe Arqueatec e serão publicados após auditoria dos parâmetros operacionais."
              />
            </Stack>
          ) : (
            <FieldResultsFallback
              eyebrow="Catálogo de Campo em Atualização"
              title="Registros Técnicos em Consolidação"
              description="Os relatórios e protocolos autorizados estão sendo compilados para disponibilização nesta seção. Entre em contato para consultar o dossiê técnico diretamente com nossos especialistas."
            />
          )}
        </Container>
      </Box>

      {/* Seção de CTAs e Encaminhamentos */}
      <FieldResultsCta />
    </Box>
  );
};

export default ResultadosEmCampo;
