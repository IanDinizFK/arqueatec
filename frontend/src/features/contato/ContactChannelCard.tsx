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
import LinkedInIcon from "@mui/icons-material/LinkedIn";
import InstagramIcon from "@mui/icons-material/Instagram";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import AccessTimeIcon from "@mui/icons-material/AccessTime";
import type { ContactChannel } from "./contact-channels";

interface ContactChannelCardProps {
  channel: ContactChannel;
}

export const ContactChannelCard: React.FC<ContactChannelCardProps> = ({ channel }) => {
  const [copied, setCopied] = useState(false);
  const [snackbarOpen, setSnackbarOpen] = useState(false);

  const getIcon = () => {
    switch (channel.id) {
      case "email":
        return <EmailIcon sx={{ fontSize: "1.75rem", color: "#1976d2" }} aria-hidden="true" />;
      case "linkedin":
        return <LinkedInIcon sx={{ fontSize: "1.75rem", color: "#0284c7" }} aria-hidden="true" />;
      case "instagram":
        return <InstagramIcon sx={{ fontSize: "1.75rem", color: "#e11d48" }} aria-hidden="true" />;
      default:
        return null;
    }
  };

  const getIconBg = () => {
    switch (channel.id) {
      case "email":
        return { bgcolor: "#eff6ff", borderColor: "#bfdbfe" };
      case "linkedin":
        return { bgcolor: "#f0f9ff", borderColor: "#bae6fd" };
      case "instagram":
        return { bgcolor: "#fff1f2", borderColor: "#fecdd3" };
      default:
        return { bgcolor: "#f8fafc", borderColor: "#e2e8f0" };
    }
  };

  const handleCopy = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(channel.value);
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

  const iconStyle = getIconBg();

  return (
    <Paper
      elevation={0}
      component="article"
      aria-labelledby={`channel-heading-${channel.id}`}
      sx={{
        p: { xs: 3, sm: 3.5 },
        borderRadius: 3,
        bgcolor: "#ffffff",
        border: "1px solid #e2e8f0",
        boxShadow: "0 2px 10px rgba(0, 0, 0, 0.03)",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        height: "100%",
        transition: "all 0.25s ease-in-out",
        position: "relative",
        overflow: "hidden",
        "&:hover": {
          transform: "translateY(-3px)",
          borderColor: "#93c5fd",
          boxShadow: "0 8px 24px -4px rgba(25, 118, 210, 0.1)",
        },
      }}
    >
      {/* Top Header */}
      <Box>
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start" sx={{ mb: 2 }}>
          <Box
            sx={{
              width: 50,
              height: 50,
              borderRadius: 2,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              bgcolor: iconStyle.bgcolor,
              border: `1px solid ${iconStyle.borderColor}`,
            }}
          >
            {getIcon()}
          </Box>
          <Chip
            icon={<AccessTimeIcon sx={{ fontSize: "0.9rem !important", color: "inherit" }} />}
            label={channel.responseExpectation}
            size="small"
            sx={{
              backgroundColor: "#f1f5f9",
              color: "#334155",
              border: "1px solid #e2e8f0",
              fontWeight: 600,
              fontSize: "0.75rem",
              py: 0.5,
            }}
          />
        </Stack>

        <Typography
          id={`channel-heading-${channel.id}`}
          variant="h5"
          component="h2"
          sx={{
            fontWeight: 700,
            color: "#0f172a",
            letterSpacing: "-0.015em",
            fontSize: { xs: "1.2rem", sm: "1.3rem" },
            mb: 0.75,
          }}
        >
          {channel.title}
        </Typography>

        <Typography
          variant="body2"
          sx={{
            color: "#475569",
            lineHeight: 1.55,
            mb: 2,
            fontSize: "0.875rem",
          }}
        >
          {channel.description}
        </Typography>

        {/* Endereço / Identificador em Destaque */}
        <Box
          sx={{
            p: 1.5,
            mb: 2.5,
            borderRadius: 2,
            bgcolor: "#f8fafc",
            border: "1px solid #e2e8f0",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <Typography
            variant="body2"
            sx={{
              fontFamily: "monospace",
              fontWeight: 600,
              color: "#1e293b",
              fontSize: "0.85rem",
              wordBreak: "break-all",
            }}
          >
            {channel.value}
          </Typography>

          <Tooltip title={copied ? "Copiado!" : "Copiar para área de transferência"}>
            <Button
              size="small"
              onClick={handleCopy}
              aria-label={`Copiar endereço ${channel.value}`}
              sx={{
                minWidth: 44,
                width: 44,
                height: 44,
                p: 0,
                color: copied ? "#16a34a" : "#475569",
                "&:hover": { color: "#1e293b", bgcolor: "#f1f5f9" },
                "&:focus-visible": {
                  outline: "2px solid #1976d2",
                  outlineOffset: 2,
                },
              }}
            >
              {copied ? (
                <CheckCircleOutlineIcon sx={{ fontSize: "1.25rem" }} />
              ) : (
                <ContentCopyIcon sx={{ fontSize: "1.15rem" }} />
              )}
            </Button>
          </Tooltip>
        </Box>

        {/* Lista de Destaques Operacionais */}
        <Box
          component="ul"
          sx={{
            m: 0,
            p: 0,
            listStyle: "none",
            display: "flex",
            flexDirection: "column",
            gap: 1.25,
            mb: 3,
          }}
        >
          {channel.highlights.map((highlight, index) => (
            <Box
              component="li"
              key={index}
              sx={{
                position: "relative",
                pl: 2,
                color: "#475569",
                fontSize: "0.8125rem",
                lineHeight: 1.5,
                "&::before": {
                  content: '""',
                  position: "absolute",
                  left: 0,
                  top: "0.55em",
                  transform: "translateY(-50%)",
                  width: 5,
                  height: 5,
                  borderRadius: "50%",
                  bgcolor: "#1976d2",
                },
              }}
            >
              {highlight}
            </Box>
          ))}
        </Box>
      </Box>

      {/* Ação Primária */}
      <Box sx={{ pt: 2, borderTop: "1px solid #f1f5f9" }}>
        <Button
          component="a"
          href={channel.href}
          target={channel.isExternal ? "_blank" : undefined}
          rel={channel.isExternal ? "noopener noreferrer" : undefined}
          aria-label={channel.accessibleLabel}
          fullWidth
          variant="contained"
          endIcon={channel.isExternal ? <OpenInNewIcon sx={{ fontSize: "1rem !important" }} /> : undefined}
          sx={{
            py: 1.1,
            minHeight: 44,
            fontWeight: 600,
            fontSize: "0.875rem",
            textTransform: "none",
            borderRadius: 2,
            bgcolor: "#1976d2",
            color: "#ffffff",
            boxShadow: "none",
            "&:hover": {
              bgcolor: "#1565c0",
              boxShadow: "0 2px 8px rgba(25, 118, 210, 0.25)",
            },
            "&:focus-visible": {
              outline: "2px solid #1976d2",
              outlineOffset: 2,
            },
          }}
        >
          {channel.actionLabel}
        </Button>
      </Box>

      {/* Snackbar de confirmação de cópia */}
      <Snackbar
        open={snackbarOpen}
        autoHideDuration={3000}
        onClose={() => setSnackbarOpen(false)}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        <Alert onClose={() => setSnackbarOpen(false)} severity="success" sx={{ width: "100%" }}>
          {channel.value} copiado com sucesso!
        </Alert>
      </Snackbar>
    </Paper>
  );
};

export default ContactChannelCard;
