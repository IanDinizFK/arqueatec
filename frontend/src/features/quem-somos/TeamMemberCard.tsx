import React, { useState } from "react";
import { Box, Button, Chip, Paper, Stack, Typography, alpha } from "@mui/material";
import BadgeOutlinedIcon from "@mui/icons-material/BadgeOutlined";
import LinkedInIcon from "@mui/icons-material/LinkedIn";
import SchoolOutlinedIcon from "@mui/icons-material/SchoolOutlined";
import type { TeamMember } from "./team-members";
import { isAuthorizedTeamMember } from "./team-members";

interface TeamMemberCardProps {
  member: TeamMember;
  index?: number;
}

interface SocialLinkConfig {
  icon: React.ReactNode;
  label: string;
  hoverBg: string;
  hoverColor: string;
  ariaLabel: string;
}

function getSocialConfig(url: string, memberName: string): SocialLinkConfig {
  const isLattes = url.includes("lattes.cnpq.br");
  const isLinkedIn = url.includes("linkedin.com");

  if (isLattes) {
    return {
      icon: <SchoolOutlinedIcon aria-hidden="true" sx={{ color: "#0284c7" }} />,
      label: "Currículo Lattes",
      hoverBg: alpha("#0284c7", 0.08),
      hoverColor: "#0369a1",
      ariaLabel: `Currículo Lattes de ${memberName} no CNPq (abre em nova aba)`,
    };
  }

  if (isLinkedIn) {
    return {
      icon: <LinkedInIcon aria-hidden="true" sx={{ color: "#0a66c2" }} />,
      label: "LinkedIn",
      hoverBg: alpha("#0a66c2", 0.08),
      hoverColor: "#0a66c2",
      ariaLabel: `Perfil de ${memberName} no LinkedIn (abre em nova aba)`,
    };
  }

  return {
    icon: <LinkedInIcon aria-hidden="true" sx={{ color: "#0a66c2" }} />,
    label: "Perfil Profissional",
    hoverBg: alpha("#0a66c2", 0.08),
    hoverColor: "#0a66c2",
    ariaLabel: `Perfil profissional de ${memberName} (abre em nova aba)`,
  };
}

export const TeamMemberCard: React.FC<TeamMemberCardProps> = ({ member, index }) => {
  const [imageError, setImageError] = useState(false);

  // Validação estrita de integridade
  if (!isAuthorizedTeamMember(member)) {
    return null;
  }

  const headingId = `member-heading-${member.id}`;

  return (
    <Paper
      component="article"
      aria-labelledby={headingId}
      elevation={0}
      sx={{
        p: { xs: 2.5, sm: 3 },
        borderRadius: 3.5,
        border: "1px solid",
        borderColor: "#e2e8f0",
        bgcolor: "#ffffff",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        animation:
          index !== undefined
            ? `teamCardEntrance 0.6s cubic-bezier(0.16, 1, 0.3, 1) ${0.1 + index * 0.08}s backwards`
            : undefined,
        transition: "border-color 0.25s ease, box-shadow 0.25s ease, transform 0.25s ease",
        "&:hover": {
          borderColor: "primary.light",
          boxShadow: "0 16px 36px rgba(0, 0, 0, 0.1)",
          transform: "translateY(-5px)",
        },
        "@keyframes teamCardEntrance": {
          from: {
            opacity: 0,
            transform: "translateY(24px)",
          },
          to: {
            opacity: 1,
            transform: "translateY(0)",
          },
        },
        "@media (prefers-reduced-motion: reduce)": {
          animation: "none",
          transition: "none",
          "&:hover": {
            transform: "none",
          },
        },
      }}
    >
      {/* Container de Foto com Aspect Ratio reservado e alinhamento no topo */}
      <Box
        sx={{
          width: "100%",
          aspectRatio: "1 / 1.1",
          borderRadius: 2.5,
          overflow: "hidden",
          bgcolor: "#f1f5f9",
          border: "1px solid",
          borderColor: "#e2e8f0",
          mb: 2.5,
          position: "relative",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {imageError ? (
          <Box
            sx={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              color: "#64748b",
              p: 2,
              textAlign: "center",
            }}
          >
            <BadgeOutlinedIcon aria-hidden="true" sx={{ fontSize: 40, mb: 1, color: "#94a3b8" }} />
            <Typography variant="caption" sx={{ fontWeight: 600, color: "#64748b" }}>
              Foto em atualização técnica
            </Typography>
          </Box>
        ) : (
          <Box
            component="img"
            src={member.image}
            alt={member.alt}
            loading="lazy"
            width={400}
            height={440}
            onError={() => setImageError(true)}
            sx={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              objectPosition: member.objectPosition || "top center",
              display: "block",
            }}
          />
        )}
      </Box>

      {/* Identificação Principal */}
      <Stack spacing={0.5} sx={{ mb: 1.5 }}>
        <Typography
          id={headingId}
          variant="h3"
          component="h3"
          sx={{
            fontSize: "1.25rem",
            fontWeight: 700,
            color: "text.primary",
            lineHeight: 1.3,
            textWrap: "balance",
          }}
        >
          {member.name}
        </Typography>

        <Typography
          variant="subtitle2"
          sx={{
            color: "primary.main",
            fontWeight: 700,
            fontSize: "0.875rem",
            lineHeight: 1.4,
          }}
        >
          {member.role}
        </Typography>
      </Stack>

      {/* Credenciais Acadêmicas/Técnicas */}
      {member.credentials && (
        <Box sx={{ mb: 1.5 }}>
          <Chip
            label={member.credentials}
            size="small"
            sx={{
              bgcolor: alpha("#1976d2", 0.08),
              color: "primary.dark",
              fontWeight: 600,
              fontSize: "0.75rem",
              borderRadius: 1.5,
              height: "auto",
              py: 0.5,
              "& .MuiChip-label": {
                px: 1,
                whiteSpace: "normal",
              },
            }}
          />
        </Box>
      )}

      {/* Biografia / Resumo de Atuação */}
      {member.bio && (
        <Typography
          variant="body2"
          sx={{
            color: "text.secondary",
            lineHeight: 1.6,
            mb: 2,
            flexGrow: 1,
            textWrap: "pretty",
          }}
        >
          {member.bio}
        </Typography>
      )}

      {/* Link de perfil profissional (LinkedIn / Lattes) */}
      {member.socialUrl && (() => {
        const social = getSocialConfig(member.socialUrl, member.name);
        return (
          <Box sx={{ pt: 1.5, mt: "auto", borderTop: "1px solid", borderColor: "divider" }}>
            <Button
              component="a"
              href={member.socialUrl}
              target="_blank"
              rel="noopener noreferrer"
              size="small"
              startIcon={social.icon}
              aria-label={social.ariaLabel}
              sx={{
                textTransform: "none",
                fontWeight: 600,
                fontSize: "0.8125rem",
                color: "text.primary",
                px: 1.25,
                py: 0.6,
                borderRadius: 2,
                minHeight: 40,
                transition: "all 0.2s ease",
                "&:hover": {
                  bgcolor: social.hoverBg,
                  color: social.hoverColor,
                },
                "&:focus-visible": {
                  outline: "2px solid #1976d2",
                  outlineOffset: 2,
                },
              }}
            >
              {social.label}
            </Button>
          </Box>
        );
      })()}
    </Paper>
  );
};

export default TeamMemberCard;
