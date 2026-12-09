import { Box, Container, Stack, Typography } from "@mui/material";
import PersonOutlineIcon from "@mui/icons-material/PersonOutline";
import useReveal from "../hooks/useReveal";
import { ax, tint } from "../theme";

const leadership = [
  {
    name: "Dr. José Yago Rodrigues",
    role: "CEO • Doutor em Ciência de Materiais",
    summary: "Liderança científica e visão estratégica que conduzem a Arqueatec e a formulação do nanobiogel NoFire.",
  },
  {
    name: "Prof. Dr. Severino Alves Júnior",
    role: "Cofundador & Conselheiro Científico • Pesquisador 1A CNPq",
    summary: "Professor da UFPE, membro da ABC e liderança em nanotecnologia e biomateriais que deram origem ao NoFire.",
  },
];

const coreTeam = [
  {
    name: "Brenda Violane",
    role: "Controle de Qualidade",
    summary: "Técnica em Química Industrial e graduanda em Engenharia Química na UFPE, com atuação fundamental no controle de qualidade.",
  },
  {
    name: "Caroliny Oliveira",
    role: "Marketing & Projetos",
    summary: "Licenciada, mestre e doutoranda em Química, atua em marketing, idealização e elaboração de projetos.",
  },
  {
    name: "Júlia Fernanda",
    role: "Desenvolvimento de Projetos",
    summary: "Bacharel, mestre e doutoranda em Química, contribui para o desenvolvimento de diversos projetos dentro da empresa.",
  },
];

const connectorColor = tint(ax.accentSolid, 45);

const photoPlaceholderStyles = {
  width: "100%",
  aspectRatio: "1",
  borderRadius: 3,
  border: `1.5px dashed ${tint(ax.accentSolid, 45)}`,
  background: ax.surface,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  color: tint(ax.text, 60),
  mb: 2,
};

const TeamSection = () => {
  const { ref, isVisible } = useReveal<HTMLDivElement>({ threshold: 0.25, rootMargin: "-10% 0px" });

  return (
    <Box
      component="section"
      ref={ref}
      sx={{
        position: "relative",
        width: "100vw",
        mt: 6,
        left: "50%",
        transform: isVisible ? "translate(-50%, 0)" : "translate(-50%, 60px)",
        opacity: isVisible ? 1 : 0,
        transition: "transform 0.85s ease, opacity 0.85s ease",
        overflow: "hidden",
        py: { xs: 4, md: 6 },
        background: `radial-gradient(circle at top right, ${ax.bg} 0%, ${ax.bg} 55%, ${ax.bg} 100%)`,
        color: "common.white",
      }}
    >
      <Container
        maxWidth="xl"
        sx={{
          position: "relative",
          zIndex: 1,
          px: { xs: 3, sm: 4, md: 6 },
          mx: "auto",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          transition: "transform 0.9s ease 0.1s, opacity 0.9s ease 0.1s",
          transform: isVisible ? "translateY(0)" : "translateY(60px)",
          opacity: isVisible ? 1 : 0,
        }}
      >
        <Stack spacing={{ xs: 4, md: 5 }} sx={{ width: "100%" }}>
          <Stack spacing={2} textAlign="center" alignItems="center">
            <Typography
              variant="overline"
              sx={{
                fontWeight: 700,
                letterSpacing: 2,
                color: tint(ax.accentText, 75),
              }}
            >
              EQUIPE ARQUEATEC
            </Typography>
            <Typography
              variant="h3"
              sx={{
                fontWeight: 800,
                letterSpacing: { xs: 2, md: 4 },
                textTransform: "uppercase",
              }}
            >
              Liderança e Especialistas NoFire
            </Typography>
            <Typography
              variant="body1"
              sx={{
                maxWidth: 680,
                color: tint(ax.text, 78),
              }}
            >
              Uma equipe multidisciplinar que combina pesquisa científica, operações em campo e comunicação estratégica para
              levar a tecnologia NoFire a quem precisa de proteção imediata.
            </Typography>
          </Stack>

          <Box
            sx={{
              position: "relative",
              width: "100%",
              maxWidth: { xs: 720, md: 960 },
              mx: "auto",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: { xs: 5, md: 6 },
            }}
          >
            <Box
              sx={{
                position: "relative",
                display: "flex",
                justifyContent: "center",
                gap: { xs: 3, md: 5 },
                flexWrap: "wrap",
                width: "100%",
                pb: { xs: 4, md: 5 },
              }}
            >
              {leadership.map((member) => (
                <Box
                  key={member.name}
                  sx={{
                    position: "relative",
                    width: { xs: "min(260px, 100%)", md: 240 },
                    p: { xs: 2.5, md: 3 },
                    borderRadius: 3,
                    background: ax.surface,
                    border: `1px solid ${tint(ax.accentSolid, 35)}`,
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "flex-start",
                    boxShadow: `0 18px 44px ${ax.shadow}`,
                    textAlign: "left",
                    "&::after": {
                      content: '""',
                      position: "absolute",
                      bottom: { xs: -26, md: -30 },
                      left: "50%",
                      transform: "translateX(-50%)",
                      width: "2px",
                      height: { xs: 20, md: 24 },
                      background: connectorColor,
                      opacity: 0.8,
                    },
                  }}
                >
                  <Box sx={{ ...photoPlaceholderStyles, mb: 2 }}>
                    <PersonOutlineIcon sx={{ fontSize: 42 }} />
                  </Box>
                  <Stack spacing={1.1}>
                    <Typography variant="h6" sx={{ fontWeight: 800 }}>
                      {member.name}
                    </Typography>
                    <Typography variant="subtitle2" sx={{ color: tint(ax.fireText, 95), fontWeight: 600 }}>
                      {member.role}
                    </Typography>
                    <Typography variant="body2" sx={{ color: tint(ax.text, 78), lineHeight: 1.6 }}>
                      {member.summary}
                    </Typography>
                  </Stack>
                </Box>
              ))}
              <Box
                sx={{
                  position: "absolute",
                  bottom: { xs: -26, md: -30 },
                  left: "50%",
                  transform: "translateX(-50%)",
                  width: { xs: "70%", md: "50%" },
                  height: "2px",
                  background: `linear-gradient(90deg, transparent 0%, ${connectorColor} 20%, ${connectorColor} 80%, transparent 100%)`,
                  opacity: 0.9,
                }}
              />
            </Box>

            <Box
              sx={{
                width: "2px",
                height: { xs: 26, md: 34 },
                background: `linear-gradient(180deg, ${connectorColor} 0%, ${tint(ax.fireSolid, 45)} 100%)`,
                boxShadow: `0 0 18px ${tint(ax.accentSolid, 30)}`,
              }}
            />

            <Box
              sx={{
                position: "relative",
                width: "100%",
                display: "flex",
                flexWrap: "wrap",
                justifyContent: "center",
                gap: { xs: 3, md: 4 },
                pt: { xs: 4, md: 5 },
                "&::before": {
                  content: '""',
                  position: "absolute",
                  top: 0,
                  left: "50%",
                  transform: "translateX(-50%)",
                  width: { xs: "80%", md: "65%" },
                  height: "2px",
                  background: `linear-gradient(90deg, transparent 0%, ${connectorColor} 20%, ${connectorColor} 80%, transparent 100%)`,
                  opacity: 0.8,
                },
              }}
            >
              {coreTeam.map((member) => (
                <Box
                  key={member.name}
                  sx={{
                    position: "relative",
                    width: { xs: "min(240px, 100%)", sm: 220, md: 220 },
                    p: { xs: 2.2, md: 2.6 },
                    borderRadius: 3,
                    background: ax.surface,
                    border: `1px solid ${tint(ax.accentSolid, 28)}`,
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "flex-start",
                    boxShadow: `0 16px 36px ${ax.shadow}`,
                    textAlign: "left",
                    "&::before": {
                      content: '""',
                      position: "absolute",
                      top: { xs: -20, md: -26 },
                      left: "50%",
                      transform: "translateX(-50%)",
                      width: "2px",
                      height: { xs: 20, md: 26 },
                      background: connectorColor,
                      opacity: 0.8,
                    },
                  }}
                >
                  <Box sx={{ ...photoPlaceholderStyles, mb: 1.8 }}>
                    <PersonOutlineIcon sx={{ fontSize: 36 }} />
                  </Box>
                  <Stack spacing={0.9}>
                    <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                      {member.name}
                    </Typography>
                    <Typography variant="body2" sx={{ color: tint(ax.fireText, 95), fontWeight: 600 }}>
                      {member.role}
                    </Typography>
                    <Typography variant="body2" sx={{ color: tint(ax.text, 75), lineHeight: 1.6 }}>
                      {member.summary}
                    </Typography>
                  </Stack>
                </Box>
              ))}
            </Box>
          </Box>
        </Stack>
      </Container>
    </Box>
  );
};

export default TeamSection;
