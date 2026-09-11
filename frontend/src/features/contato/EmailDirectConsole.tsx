import React, { useState } from "react";
import {
  Box,
  Button,
  Chip,
  Paper,
  Stack,
  Typography,
  Tooltip,
  Snackbar,
  Alert,
} from "@mui/material";
import EmailIcon from "@mui/icons-material/Email";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import LaunchIcon from "@mui/icons-material/Launch";
import AccessTimeIcon from "@mui/icons-material/AccessTime";
import TuneIcon from "@mui/icons-material/Tune";
import { CONTACT_INFO } from "../../config/navigation";
import { EMAIL_TOPIC_PRESETS, type EmailTopicPreset } from "./contact-channels";

export const EmailDirectConsole: React.FC = () => {
  const [selectedPreset, setSelectedPreset] = useState<EmailTopicPreset | null>(EMAIL_TOPIC_PRESETS[0] || null);
  const [copied, setCopied] = useState(false);
  const [snackbarOpen, setSnackbarOpen] = useState(false);

  const buildMailtoUrl = () => {
    if (!selectedPreset) {
      return `mailto:${CONTACT_INFO.email}`;
    }
    const subject = encodeURIComponent(selectedPreset.subject);
    const body = encodeURIComponent(selectedPreset.bodyTemplate);
    return `mailto:${CONTACT_INFO.email}?subject=${subject}&body=${body}`;
  };

  const handleCopyEmail = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(CONTACT_INFO.email);
      }
      setCopied(true);
      setSnackbarOpen(true);
      setTimeout(() => setCopied(false), 3000);
    } catch {
      setCopied(true);
      setSnackbarOpen(true);
      setTimeout(() => setCopied(false), 3000);
    }
  };

  return (
    <Paper
      elevation={0}
      component="article"
      aria-labelledby="email-console-heading"
      sx={{
        p: { xs: 3.5, sm: 4.5 },
        borderRadius: 4,
        background: "linear-gradient(145deg, rgba(15, 23, 42, 0.92) 0%, rgba(8, 14, 30, 0.98) 100%)",
        border: "1px solid rgba(56, 189, 248, 0.25)",
        boxShadow: "0 24px 48px -12px rgba(0, 0, 0, 0.6), 0 0 40px -10px rgba(56, 189, 248, 0.12)",
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* Decorative top accent line */}
      <Box
        sx={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: 3,
          background: "linear-gradient(90deg, #0284c7 0%, #38bdf8 50%, #10b981 100%)",
        }}
      />

      <Stack spacing={3}>
        {/* Header do Console */}
        <Stack
          direction={{ xs: "column", sm: "row" }}
          justifyContent="space-between"
          alignItems={{ sm: "center" }}
          spacing={2}
        >
          <Stack direction="row" spacing={2} alignItems="center">
            <Box
              sx={{
                width: 54,
                height: 54,
                borderRadius: 3,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                background: "rgba(56, 189, 248, 0.1)",
                border: "1px solid rgba(56, 189, 248, 0.25)",
              }}
            >
              <EmailIcon sx={{ fontSize: "1.9rem", color: "#38bdf8" }} aria-hidden="true" />
            </Box>
            <Box>
              <Typography
                id="email-console-heading"
                variant="h5"
                component="h2"
                sx={{
                  fontWeight: 800,
                  color: "#ffffff",
                  letterSpacing: "-0.02em",
                  fontSize: { xs: "1.3rem", sm: "1.5rem" },
                }}
              >
                E-mail Corporativo & Técnico
              </Typography>
              <Typography
                variant="body2"
                sx={{ color: "#38bdf8", fontWeight: 600, fontFamily: "monospace", fontSize: "0.95rem" }}
              >
                {CONTACT_INFO.email}
              </Typography>
            </Box>
          </Stack>

          <Chip
            icon={<AccessTimeIcon sx={{ fontSize: "0.95rem !important", color: "#fbbf24" }} />}
            label="Retorno em até 24h úteis"
            size="small"
            sx={{
              backgroundColor: "rgba(251, 191, 36, 0.1)",
              color: "#fbbf24",
              border: "1px solid rgba(251, 191, 36, 0.3)",
              fontWeight: 700,
              fontSize: "0.78rem",
              py: 0.5,
              alignSelf: { xs: "flex-start", sm: "center" },
            }}
          />
        </Stack>

        <Typography variant="body2" sx={{ color: "#94a3b8", lineHeight: 1.65 }}>
          Selecione um tópico abaixo para abrir seu cliente de e-mail com assunto e estrutura pré-definidos, facilitando a análise técnica por nossos pesquisadores sem exigir preenchimento de cadastros.
        </Typography>

        {/* Seletores Rápidos de Tópico (Interação Inteligente sem Coleta) */}
        <Box
          sx={{
            p: 2.5,
            borderRadius: 3,
            backgroundColor: "rgba(255, 255, 255, 0.025)",
            border: "1px solid rgba(255, 255, 255, 0.08)",
          }}
        >
          <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1.5 }}>
            <TuneIcon sx={{ fontSize: "1rem", color: "#94a3b8" }} aria-hidden="true" />
            <Typography variant="caption" sx={{ fontWeight: 700, color: "#cbd5e1", textTransform: "uppercase", letterSpacing: "0.05em" }}>
              Personalizar Assunto do E-mail:
            </Typography>
          </Stack>

          <Stack direction="row" flexWrap="wrap" gap={1}>
            {EMAIL_TOPIC_PRESETS.map((preset) => {
              const isSelected = selectedPreset?.id === preset.id;
              return (
                <Chip
                  key={preset.id}
                  label={preset.label}
                  clickable
                  onClick={() => setSelectedPreset(isSelected ? null : preset)}
                  sx={{
                    fontWeight: 600,
                    fontSize: "0.82rem",
                    transition: "all 0.2s ease-in-out",
                    backgroundColor: isSelected ? "#0284c7" : "rgba(255, 255, 255, 0.06)",
                    color: isSelected ? "#ffffff" : "#cbd5e1",
                    borderColor: isSelected ? "#38bdf8" : "rgba(255, 255, 255, 0.12)",
                    "&:hover": {
                      backgroundColor: isSelected ? "#0369a1" : "rgba(56, 189, 248, 0.15)",
                    },
                    "&:focus-visible": {
                      outline: "2px solid #38bdf8",
                      outlineOffset: 1,
                    },
                  }}
                  variant={isSelected ? "filled" : "outlined"}
                />
              );
            })}
          </Stack>

          {selectedPreset && (
            <Box sx={{ mt: 2, pt: 1.5, borderTop: "1px dashed rgba(255, 255, 255, 0.1)" }}>
              <Typography variant="caption" sx={{ color: "#64748b", display: "block", mb: 0.5 }}>
                Assunto que será inserido automaticamente no seu cliente:
              </Typography>
              <Typography variant="body2" sx={{ color: "#38bdf8", fontWeight: 600, fontStyle: "italic" }}>
                &ldquo;{selectedPreset.subject}&rdquo;
              </Typography>
            </Box>
          )}
        </Box>

        {/* Botões de Ação */}
        <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ pt: 1 }}>
          <Button
            variant="contained"
            component="a"
            href={buildMailtoUrl()}
            aria-label={`Enviar e-mail para ${CONTACT_INFO.email}`}
            endIcon={<LaunchIcon sx={{ fontSize: "1.1rem" }} aria-hidden="true" />}
            sx={{
              flex: 1.6,
              minHeight: 52,
              borderRadius: 2.5,
              textTransform: "none",
              fontWeight: 800,
              fontSize: "1rem",
              backgroundColor: "#0284c7",
              color: "#ffffff",
              boxShadow: "0 8px 24px -4px rgba(2, 132, 199, 0.4)",
              "&:hover": {
                backgroundColor: "#0369a1",
                boxShadow: "0 12px 28px -4px rgba(2, 132, 199, 0.6)",
              },
              "&:focus-visible": {
                outline: "3px solid #38bdf8",
                outlineOffset: 2,
              },
            }}
          >
            Abrir no seu E-mail
          </Button>

          <Tooltip title={copied ? "Copiado para a área de transferência!" : "Copiar endereço de e-mail"} arrow>
            <Button
              variant="outlined"
              onClick={handleCopyEmail}
              aria-label={`Copiar endereço ${CONTACT_INFO.email}`}
              startIcon={
                copied ? (
                  <CheckCircleOutlineIcon sx={{ color: "#34d399" }} />
                ) : (
                  <ContentCopyIcon sx={{ color: "#94a3b8" }} />
                )
              }
              sx={{
                flex: 1,
                minHeight: 52,
                borderRadius: 2.5,
                textTransform: "none",
                fontWeight: 700,
                fontSize: "0.95rem",
                borderColor: copied ? "#34d399" : "rgba(255, 255, 255, 0.2)",
                color: copied ? "#34d399" : "#ffffff",
                backgroundColor: copied ? "rgba(52, 211, 153, 0.08)" : "rgba(255, 255, 255, 0.03)",
                "&:hover": {
                  borderColor: "#38bdf8",
                  backgroundColor: "rgba(56, 189, 248, 0.1)",
                },
                "&:focus-visible": {
                  outline: "3px solid #38bdf8",
                  outlineOffset: 2,
                },
              }}
            >
              {copied ? "E-mail Copiado!" : "Copiar Endereço"}
            </Button>
          </Tooltip>
        </Stack>
      </Stack>

      <Snackbar
        open={snackbarOpen}
        autoHideDuration={3000}
        onClose={() => setSnackbarOpen(false)}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert
          onClose={() => setSnackbarOpen(false)}
          severity="success"
          variant="filled"
          sx={{ width: "100%", bgcolor: "#059669", color: "#ffffff", fontWeight: 700 }}
        >
          {CONTACT_INFO.email} copiado com sucesso!
        </Alert>
      </Snackbar>
    </Paper>
  );
};

export default EmailDirectConsole;
