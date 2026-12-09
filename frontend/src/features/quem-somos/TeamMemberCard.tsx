import React, { useState } from "react";
import { Box, Button, Chip, Paper, Typography } from "@mui/material";
import BadgeOutlinedIcon from "@mui/icons-material/BadgeOutlined";
import LinkedInIcon from "@mui/icons-material/LinkedIn";
import SchoolOutlinedIcon from "@mui/icons-material/SchoolOutlined";
import type { TeamMember } from "./team-members";
import { isAuthorizedTeamMember } from "./team-members";
import { useI18n } from "../../i18n/useI18n";
import type { TeamMemberMessageId } from "../../i18n/messages";
import { ax, tint } from "../../theme";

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
  const isOrcid = url.includes("orcid.org");

  if (isLattes) {
    return {
      icon: <SchoolOutlinedIcon aria-hidden="true" sx={{ color: ax.accentText }} />,
      label: "Currículo Lattes",
      hoverBg: tint(ax.accentSolid, 8),
      hoverColor: ax.accentHover,
      ariaLabel: `Currículo Lattes de ${memberName} no CNPq (abre em nova aba)`,
    };
  }

  if (isLinkedIn) {
    return {
      icon: <LinkedInIcon aria-hidden="true" sx={{ color: ax.accentText }} />,
      label: "LinkedIn",
      hoverBg: tint(ax.accentSolid, 8),
      hoverColor: ax.accentHover,
      ariaLabel: `Perfil de ${memberName} no LinkedIn (abre em nova aba)`,
    };
  }

  if (isOrcid) {
    return {
      icon: (
        <Box
          component="span"
          sx={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            width: 18,
            height: 18,
            borderRadius: "50%",
            bgcolor: ax.limeSolid,
            color: ax.onAccent,
            fontWeight: 800,
            fontSize: "10px",
            lineHeight: 1,
          }}
          aria-hidden="true"
        >
          iD
        </Box>
      ),
      label: "ORCID",
      hoverBg: tint(ax.limeSolid, 12),
      hoverColor: ax.limeHover,
      ariaLabel: `Perfil de ${memberName} no ORCID (abre em nova aba)`,
    };
  }

  return {
    icon: <LinkedInIcon aria-hidden="true" sx={{ color: ax.accentText }} />,
    label: "Perfil Profissional",
    hoverBg: tint(ax.accentSolid, 8),
    hoverColor: ax.accentHover,
    ariaLabel: `Perfil profissional de ${memberName} (abre em nova aba)`,
  };
}

export const TeamMemberCard: React.FC<TeamMemberCardProps> = ({ member, index }) => {
  const [imageError, setImageError] = useState(false);
  const { messages } = useI18n();

  // Validação estrita de integridade
  if (!isAuthorizedTeamMember(member)) {
    return null;
  }

  const headingId = `member-heading-${member.id}`;
  const localizedMember = messages.about.localized.members[member.id as TeamMemberMessageId];

  const renderSocialButton = (url: string) => {
    const social = getSocialConfig(url, member.name);
    return (
      <Button
        key={url}
        component="a"
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        size="small"
        startIcon={social.icon}
        aria-label={social.ariaLabel}
        sx={{
          textTransform: "none",
          fontWeight: 600,
          fontSize: "0.75rem",
          color: "text.primary",
          px: 1,
          py: 0.35,
          borderRadius: 1.5,
          minHeight: 30,
          transition: "all 0.2s ease",
          "&:hover": {
            bgcolor: social.hoverBg,
            color: social.hoverColor,
          },
          "&:focus-visible": {
            outline: `2px solid ${ax.focus}`,
            outlineOffset: 2,
          },
        }}
      >
        {social.label}
      </Button>
    );
  };

  return (
    <Paper
      component="article"
      aria-labelledby={headingId}
      elevation={0}
      sx={{
        borderRadius: 3,
        border: "1px solid",
        borderColor: ax.border,
        bgcolor: ax.surface,
        height: "100%",
        width: "100%",
        overflow: "hidden",
        display: "flex",
        flexDirection: { xs: "column", sm: "row" },
        animation:
          index !== undefined
            ? `teamCardEntrance 0.5s cubic-bezier(0.16, 1, 0.3, 1) ${0.08 + index * 0.06}s backwards`
            : undefined,
        transition: "border-color 0.25s ease, box-shadow 0.25s ease, transform 0.25s ease",
        "&:hover": {
          borderColor: "primary.light",
          boxShadow: `0 10px 24px ${ax.shadow}`,
          transform: "translateY(-3px)",
        },
        "@keyframes teamCardEntrance": {
          from: {
            opacity: 0,
            transform: "translateY(20px)",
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
      {/* Container de Foto lateral compacto */}
      <Box
        sx={{
          width: { xs: "100%", sm: 135, md: 145 },
          minWidth: { sm: 135, md: 145 },
          height: { xs: 150, sm: "auto" },
          bgcolor: ax.bgAlt,
          position: "relative",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
          borderRight: { sm: "1px solid" },
          borderBottom: { xs: "1px solid", sm: "none" },
          borderColor: ax.border,
        }}
      >
        {imageError ? (
          <Box
            sx={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              color: ax.textSubtle,
              p: 1.5,
              textAlign: "center",
            }}
          >
            <BadgeOutlinedIcon aria-hidden="true" sx={{ fontSize: 32, mb: 0.5, color: ax.textSubtle }} />
            <Typography variant="caption" sx={{ fontWeight: 600, color: ax.textSubtle, fontSize: "0.7rem", lineHeight: 1.2 }}>
              Foto em atualização técnica
            </Typography>
          </Box>
        ) : (
          <Box
            component="img"
            src={member.image}
            alt={localizedMember.alt}
            loading="lazy"
            width={145}
            height={200}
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

      {/* Conteúdo textual e ações */}
      <Box
        sx={{
          p: { xs: 2, sm: 2.25 },
          display: "flex",
          flexDirection: "column",
          flexGrow: 1,
          minWidth: 0,
        }}
      >
        {/* Identificação Principal */}
        <Box sx={{ mb: 0.75 }}>
          <Typography
            id={headingId}
            variant="h3"
            component="h3"
            sx={{
              fontSize: { xs: "1.025rem", sm: "1.075rem" },
              fontWeight: 700,
              color: "text.primary",
              lineHeight: 1.25,
            }}
          >
            {member.name}
          </Typography>

          <Typography
            variant="subtitle2"
            sx={{
              color: "primary.main",
              fontWeight: 600,
              fontSize: "0.8rem",
              lineHeight: 1.3,
              mt: 0.25,
            }}
          >
            {localizedMember.role}
          </Typography>
        </Box>

        {/* Credenciais Acadêmicas/Técnicas */}
        {member.credentials && (
          <Box sx={{ mb: 1 }}>
            <Chip
              label={localizedMember.credentials}
              size="small"
              sx={{
                bgcolor: tint(ax.accentSolid, 8),
                color: "primary.dark",
                fontWeight: 600,
                fontSize: "0.6875rem",
                borderRadius: 1.25,
                height: "auto",
                py: 0.3,
                "& .MuiChip-label": {
                  px: 0.75,
                  whiteSpace: "normal",
                  lineHeight: 1.3,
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
              fontSize: "0.8rem",
              lineHeight: 1.45,
              mb: 1.5,
              flexGrow: 1,
              display: "-webkit-box",
              WebkitLineClamp: { xs: 4, sm: 3, md: 4 },
              WebkitBoxOrient: "vertical",
              overflow: "hidden",
            }}
          >
            {localizedMember.bio}
          </Typography>
        )}

        {/* Links de perfis profissionais (Lattes, LinkedIn, ORCID) */}
        {(member.socialUrl || member.secondaryUrl) && (
          <Box
            sx={{
              pt: 1,
              mt: "auto",
              borderTop: "1px solid",
              borderColor: "divider",
              display: "flex",
              flexWrap: "wrap",
              gap: 0.75,
              alignItems: "center",
            }}
          >
            {member.socialUrl && renderSocialButton(member.socialUrl)}
            {member.secondaryUrl && renderSocialButton(member.secondaryUrl)}
          </Box>
        )}
      </Box>
    </Paper>
  );
};

export default TeamMemberCard;
