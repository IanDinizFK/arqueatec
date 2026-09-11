import React from "react";
import { Box, Chip, Grid, Paper, Stack, Typography } from "@mui/material";
import HelpOutlineIcon from "@mui/icons-material/HelpOutline";
import PlaceOutlinedIcon from "@mui/icons-material/PlaceOutlined";
import AgricultureOutlinedIcon from "@mui/icons-material/AgricultureOutlined";
import TaskAltOutlinedIcon from "@mui/icons-material/TaskAltOutlined";
import { CONTACT_GUIDANCE_ITEMS } from "./contact-channels";

export const ContactGuidanceCard: React.FC = () => {
  const getTopicIcon = (index: number) => {
    switch (index) {
      case 0:
        return <PlaceOutlinedIcon sx={{ color: "#38bdf8", fontSize: "1.3rem" }} aria-hidden="true" />;
      case 1:
        return <AgricultureOutlinedIcon sx={{ color: "#34d399", fontSize: "1.3rem" }} aria-hidden="true" />;
      case 2:
        return <TaskAltOutlinedIcon sx={{ color: "#fbbf24", fontSize: "1.3rem" }} aria-hidden="true" />;
      default:
        return null;
    }
  };

  return (
    <Paper
      elevation={0}
      component="section"
      aria-labelledby="contact-guidance-heading"
      sx={{
        p: { xs: 3, sm: 4.5 },
        borderRadius: 4,
        background: "linear-gradient(180deg, rgba(15, 23, 42, 0.7) 0%, rgba(10, 15, 30, 0.85) 100%)",
        border: "1px solid rgba(255, 255, 255, 0.08)",
      }}
    >
      <Stack spacing={1.5} sx={{ mb: 3 }}>
        <Box>
          <Chip
            icon={<HelpOutlineIcon sx={{ fontSize: "0.9rem !important", color: "#38bdf8" }} />}
            label="Como Agilizar seu Atendimento"
            size="small"
            sx={{
              backgroundColor: "rgba(56, 189, 248, 0.08)",
              color: "#38bdf8",
              border: "1px solid rgba(56, 189, 248, 0.2)",
              fontWeight: 700,
              fontSize: "0.75rem",
              mb: 1,
            }}
          />
        </Box>
        <Typography
          id="contact-guidance-heading"
          variant="h5"
          component="h2"
          sx={{
            fontWeight: 700,
            color: "#ffffff",
            letterSpacing: "-0.015em",
            fontSize: { xs: "1.25rem", sm: "1.45rem" },
          }}
        >
          O que incluir no seu primeiro e-mail ou mensagem
        </Typography>
        <Typography variant="body2" sx={{ color: "#94a3b8", lineHeight: 1.65, maxWidth: "800px" }}>
          Para que nossos pesquisadores e engenheiros retornem com análises preliminares precisas e propostas técnicas customizadas, sugerimos mencionar os pontos abaixo:
        </Typography>
      </Stack>

      <Grid container spacing={3}>
        {CONTACT_GUIDANCE_ITEMS.map((item, index) => (
          <Grid key={item.id} size={{ xs: 12, md: 4 }}>
            <Box
              sx={{
                p: 2.5,
                borderRadius: 3,
                backgroundColor: "rgba(255, 255, 255, 0.03)",
                border: "1px solid rgba(255, 255, 255, 0.06)",
                height: "100%",
                transition: "all 0.2s ease-in-out",
                "&:hover": {
                  backgroundColor: "rgba(255, 255, 255, 0.05)",
                  borderColor: "rgba(255, 255, 255, 0.12)",
                },
              }}
            >
              <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 1.5 }}>
                <Box
                  sx={{
                    width: 36,
                    height: 36,
                    borderRadius: 2,
                    backgroundColor: "rgba(255, 255, 255, 0.05)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  {getTopicIcon(index)}
                </Box>
                <Typography variant="subtitle1" sx={{ fontWeight: 700, color: "#f1f5f9", fontSize: "1rem" }}>
                  {item.topic}
                </Typography>
              </Stack>
              <Typography variant="body2" sx={{ color: "#cbd5e1", lineHeight: 1.6, fontSize: "0.875rem" }}>
                {item.detail}
              </Typography>
            </Box>
          </Grid>
        ))}
      </Grid>
    </Paper>
  );
};

export default ContactGuidanceCard;
