import React from "react";
import { Box, Chip, Grid, Paper, Stack, Typography } from "@mui/material";
import TimelineIcon from "@mui/icons-material/Timeline";
import { PROTOCOL_STEPS } from "./contact-channels";

export const ContactProtocolSteps: React.FC = () => {
  return (
    <Paper
      elevation={0}
      component="section"
      aria-labelledby="protocol-heading"
      sx={{
        p: { xs: 3.5, sm: 4 },
        borderRadius: 3,
        bgcolor: "#ffffff",
        border: "1px solid #e2e8f0",
        boxShadow: "0 2px 10px rgba(0, 0, 0, 0.03)",
      }}
    >
      <Stack spacing={1.5} sx={{ mb: 3.5 }}>
        <Box>
          <Chip
            icon={<TimelineIcon sx={{ fontSize: "0.9rem !important", color: "#1976d2" }} />}
            label="Transparência Operacional"
            size="small"
            sx={{
              backgroundColor: "#eff6ff",
              color: "#1d4ed8",
              border: "1px solid #bfdbfe",
              fontWeight: 700,
              fontSize: "0.75rem",
              mb: 0.5,
            }}
          />
        </Box>
        <Typography
          id="protocol-heading"
          variant="h5"
          component="h2"
          sx={{
            fontWeight: 700,
            color: "#0f172a",
            letterSpacing: "-0.015em",
            fontSize: { xs: "1.25rem", sm: "1.4rem" },
          }}
        >
          O que acontece após o seu contato?
        </Typography>
        <Typography variant="body2" sx={{ color: "#64748b", lineHeight: 1.6, maxWidth: "800px" }}>
          Nosso fluxo de atendimento técnico foi desenhado para eliminar burocracia e entregar respostas científicas e comerciais rápidas para sua safra ou propriedade.
        </Typography>
      </Stack>

      <Grid container spacing={2.5}>
        {PROTOCOL_STEPS.map((step) => (
          <Grid key={step.step} size={{ xs: 12, md: 4 }}>
            <Box
              sx={{
                p: 2.5,
                borderRadius: 2.5,
                backgroundColor: "#f8fafc",
                border: "1px solid #e2e8f0",
                height: "100%",
                position: "relative",
                transition: "all 0.2s ease-in-out",
                "&:hover": {
                  borderColor: "#bfdbfe",
                  backgroundColor: "#ffffff",
                  boxShadow: "0 4px 12px rgba(25, 118, 210, 0.08)",
                  transform: "translateY(-2px)",
                },
              }}
            >
              <Typography
                variant="h3"
                sx={{
                  fontWeight: 900,
                  color: "#1976d2",
                  fontSize: "1.75rem",
                  lineHeight: 1,
                  mb: 1,
                  fontFamily: "monospace",
                }}
              >
                {step.step}
              </Typography>
              <Typography variant="subtitle2" sx={{ fontWeight: 700, color: "#0f172a", mb: 0.75 }}>
                {step.title}
              </Typography>
              <Typography variant="body2" sx={{ color: "#475569", lineHeight: 1.55, fontSize: "0.85rem" }}>
                {step.description}
              </Typography>
            </Box>
          </Grid>
        ))}
      </Grid>
    </Paper>
  );
};

export default ContactProtocolSteps;
