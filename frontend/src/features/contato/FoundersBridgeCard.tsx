import React from "react";
import { Avatar, Box, Chip, Paper, Stack, Typography } from "@mui/material";
import VerifiedOutlinedIcon from "@mui/icons-material/VerifiedOutlined";
import ScienceIcon from "@mui/icons-material/Science";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";

export const FoundersBridgeCard: React.FC = () => {
  return (
    <Paper
      elevation={0}
      component="aside"
      aria-labelledby="founders-bridge-heading"
      sx={{
        p: { xs: 3, sm: 3.5 },
        borderRadius: 3,
        bgcolor: "#ffffff",
        border: "1px solid #e2e8f0",
        boxShadow: "0 2px 10px rgba(0, 0, 0, 0.03)",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
      }}
    >
      <Box>
        <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}>
          <Chip
            icon={<ScienceIcon sx={{ fontSize: "0.85rem !important", color: "#1976d2" }} />}
            label="Corpo Científico & Liderança"
            size="small"
            sx={{
              backgroundColor: "#eff6ff",
              color: "#1d4ed8",
              border: "1px solid #bfdbfe",
              fontWeight: 700,
              fontSize: "0.75rem",
            }}
          />
        </Stack>

        <Typography
          id="founders-bridge-heading"
          variant="h6"
          component="h2"
          sx={{
            fontWeight: 700,
            color: "#0f172a",
            fontSize: { xs: "1.1rem", sm: "1.2rem" },
            letterSpacing: "-0.015em",
            mb: 1.25,
          }}
        >
          Diálogo Direto com Quem Desenvolve a Tecnologia
        </Typography>

        <Typography variant="body2" sx={{ color: "#475569", lineHeight: 1.6, mb: 2.5, fontSize: "0.875rem" }}>
          Ao entrar em contato com a Arqueatec, suas dúvidas agronômicas, ambientais e comerciais são tratadas diretamente com nossos fundadores e doutores em ciência de materiais.
        </Typography>

        {/* Card do Dr. José Yago */}
        <Box
          sx={{
            p: 2,
            borderRadius: 2.5,
            backgroundColor: "#f8fafc",
            border: "1px solid #e2e8f0",
            mb: 2.5,
          }}
        >
          <Stack direction="row" spacing={2} alignItems="center">
            <Avatar
              src="/assets/team/jose-yago.jpg"
              alt="Dr. José Yago"
              sx={{
                width: 56,
                height: 56,
                border: "2px solid #1976d2",
                boxShadow: "0 2px 8px rgba(25, 118, 210, 0.2)",
              }}
            />
            <Box>
              <Stack direction="row" spacing={0.75} alignItems="center">
                <Typography variant="subtitle2" sx={{ fontWeight: 700, color: "#0f172a" }}>
                  Dr. José Yago
                </Typography>
                <VerifiedOutlinedIcon sx={{ fontSize: "1rem", color: "#1976d2" }} aria-label="Verificado" />
              </Stack>
              <Typography variant="caption" sx={{ color: "#1976d2", fontWeight: 700, display: "block" }}>
                CEO & Doutor em Ciência de Materiais
              </Typography>
              <Typography variant="caption" sx={{ color: "#64748b" }}>
                Especialista em nanobiopolímeros retardantes
              </Typography>
            </Box>
          </Stack>
        </Box>
      </Box>

      {/* Compromissos do Atendimento */}
      <Box sx={{ pt: 2, borderTop: "1px solid #f1f5f9" }}>
        <Typography
          variant="caption"
          sx={{
            color: "#475569",
            textTransform: "uppercase",
            fontWeight: 700,
            letterSpacing: "0.06em",
            display: "block",
            mb: 1.25,
            fontSize: "0.75rem",
          }}
        >
          Garantias do Atendimento Arqueatec:
        </Typography>
        <Stack spacing={0.85}>
          <Typography variant="caption" sx={{ color: "#334155", display: "flex", alignItems: "center", gap: 1, fontSize: "0.8rem" }}>
            <CheckCircleOutlineIcon sx={{ fontSize: "1rem", color: "#16a34a" }} /> Sem respostas automáticas genéricas
          </Typography>
          <Typography variant="caption" sx={{ color: "#334155", display: "flex", alignItems: "center", gap: 1, fontSize: "0.8rem" }}>
            <CheckCircleOutlineIcon sx={{ fontSize: "1rem", color: "#16a34a" }} /> Avaliação técnica da dosagem por hectare
          </Typography>
          <Typography variant="caption" sx={{ color: "#334155", display: "flex", alignItems: "center", gap: 1, fontSize: "0.8rem" }}>
            <CheckCircleOutlineIcon sx={{ fontSize: "1rem", color: "#16a34a" }} /> Confidencialidade e rigor em ensaios
          </Typography>
        </Stack>
      </Box>
    </Paper>
  );
};

export default FoundersBridgeCard;
