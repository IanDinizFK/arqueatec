import React from "react";
import { Box, Chip, Paper, Stack, Typography } from "@mui/material";
import ShieldOutlinedIcon from "@mui/icons-material/ShieldOutlined";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import { PRIVACY_STATEMENT } from "./contact-channels";

export const PrivacyNoticeCard: React.FC = () => {
  return (
    <Paper
      elevation={0}
      component="section"
      aria-labelledby="privacy-notice-heading"
      sx={{
        p: { xs: 3, sm: 3.5 },
        borderRadius: 3,
        bgcolor: "#ffffff",
        border: "1px solid #e2e8f0",
        boxShadow: "0 2px 10px rgba(0, 0, 0, 0.03)",
        position: "relative",
        overflow: "hidden",
      }}
    >
      <Stack direction={{ xs: "column", sm: "row" }} spacing={2.5} alignItems={{ sm: "flex-start" }}>
        <Box
          sx={{
            width: 48,
            height: 48,
            borderRadius: 2,
            backgroundColor: "rgba(22, 163, 74, 0.1)",
            border: "1px solid rgba(22, 163, 74, 0.25)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
          }}
        >
          <ShieldOutlinedIcon sx={{ fontSize: "1.75rem", color: "#15803d" }} aria-hidden="true" />
        </Box>

        <Box sx={{ flex: 1 }}>
          <Box sx={{ mb: 1 }}>
            <Chip
              icon={<LockOutlinedIcon sx={{ fontSize: "0.85rem !important", color: "#15803d !important" }} />}
              label={PRIVACY_STATEMENT.badge}
              size="small"
              sx={{
                backgroundColor: "rgba(22, 163, 74, 0.08)",
                color: "#15803d",
                border: "1px solid rgba(22, 163, 74, 0.25)",
                fontWeight: 700,
                fontSize: "0.75rem",
              }}
            />
          </Box>

          <Typography
            id="privacy-notice-heading"
            variant="h6"
            component="h2"
            sx={{
              fontWeight: 700,
              color: "#0f172a",
              letterSpacing: "-0.015em",
              fontSize: { xs: "1.05rem", sm: "1.15rem" },
              mb: 1,
            }}
          >
            {PRIVACY_STATEMENT.title}
          </Typography>

          <Typography
            variant="body2"
            sx={{
              color: "#475569",
              lineHeight: 1.6,
              fontSize: "0.875rem",
            }}
          >
            {PRIVACY_STATEMENT.description}
          </Typography>
        </Box>
      </Stack>
    </Paper>
  );
};

export default PrivacyNoticeCard;
