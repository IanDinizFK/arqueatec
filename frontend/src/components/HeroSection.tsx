import { Box, Typography, Container, Button, Stack } from '@mui/material';
import { keyframes } from '@mui/system';
import useReveal from '../hooks/useReveal';
import { ax, tint } from "../theme";

const fadeIn = keyframes`
  from {
    opacity: 0;
    transform: translateY(40px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
`;

const slideIn = keyframes`
  0% {
    transform: translateX(-100%);
    opacity: 0;
  }
  60% {
    transform: translateX(20px);
  }
  100% {
    transform: translateX(0);
    opacity: 1;
  }
`;

const glowPulse = keyframes`
  0% {
    text-shadow: 0 0 10px ${tint(ax.inverseAccent, 15)};
  }
  50% {
    text-shadow: 0 0 20px ${tint(ax.inverseAccent, 50)}, 0 0 34px ${tint(ax.inverseAccent, 35)};
  }
  100% {
    text-shadow: 0 0 10px ${tint(ax.inverseAccent, 15)};
  }
`;

const floatAnimation = keyframes`
  0% {
    transform: translateY(0px);
  }
  50% {
    transform: translateY(-15px);
  }
  100% {
    transform: translateY(0px);
  }
`;

const scaleIn = keyframes`
  0% {
    transform: scale(1.2);
    opacity: 0;
  }
  100% {
    transform: scale(1);
    opacity: 1;
  }
`;

const HeroSection = () => {
  const { ref: heroRef, isVisible } = useReveal<HTMLDivElement>({ threshold: 0.2, rootMargin: '-10% 0px' });

  return (
    <Box
      ref={heroRef}
      sx={{
        position: 'relative',
        height: '100vh',
        width: '100%',
        minWidth: '100vw',
        margin: 0,
        padding: 0,
        left: '50%',
        transform: 'translateX(-50%)',
        opacity: isVisible ? 1 : 0,
        transition: 'opacity 1s ease',
        overflow: 'hidden',
        backgroundImage: 'url(/background_inicio.jpg)',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
        backgroundAttachment: 'fixed',
        display: 'flex',
        alignItems: 'center',
        '&::before': {
          content: '""',
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: `linear-gradient(135deg, ${tint(ax.inverseBg, 92)} 0%, ${tint(ax.inverseSurface, 85)} 55%, ${tint(ax.inverseSurface, 75)} 100%)`,
          zIndex: 1,
        },
        '&::after': {
          content: '""',
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: `linear-gradient(120deg, ${tint(ax.inverseAccent, 22)} 0%, ${tint(ax.inverseAccent, 18)} 45%, ${tint(ax.inverseAccent, 20)} 100%), url(/wave-pattern.svg)`,
          backgroundRepeat: 'no-repeat',
          backgroundSize: 'cover',
          opacity: 0.25,
          zIndex: 1,
          animation: `${floatAnimation} 15s ease-in-out infinite`,
        }
      }}
    >
      <Container
        maxWidth={false}
        sx={{
          position: 'relative',
          zIndex: 2,
          pl: { xs: 2, sm: 4, md: 8 },
          pr: { xs: 2, sm: 6, md: 10 },
          width: '100%',
          maxWidth: '100%',
          margin: 0,
          display: 'flex',
          justifyContent: 'flex-end',
          alignItems: 'center',
          transform: isVisible ? 'translateY(0)' : 'translateY(60px)',
          opacity: isVisible ? 1 : 0,
          transition: 'transform 1s ease 0.1s, opacity 1s ease 0.1s'
        }}
      >
        <Box
          sx={{
            opacity: isVisible ? 1 : 0,
            animation: isVisible ? `${fadeIn} 1s ease-out` : 'none',
            maxWidth: { xs: '90%', md: '600px' },
            textAlign: 'right',
            ml: { xs: 0, md: 'auto' },
            mr: { xs: 0, md: 4 },
          }}
        >
          <Typography
            variant="h1"
            sx={{
              fontWeight: 'bold',
              fontSize: { xs: '2.6rem', md: '4.1rem' },
              textTransform: 'uppercase',
              animation: isVisible
                ? `${slideIn} 1.2s cubic-bezier(0.23, 1, 0.32, 1)`
                : 'none',
              backgroundImage: `linear-gradient(120deg, ${ax.inverseText} 0%, ${ax.inverseAccent} 45%, ${ax.inverseText} 100%)`,
              backgroundClip: 'text',
              color: 'transparent',
              textShadow: `0 0 18px ${tint(ax.inverseAccent, 35)}`,
              letterSpacing: '0.1em'
            }}
          >
            Arqueatec
          </Typography>
          <Typography
            variant="h3"
            sx={{
              color: ax.inverseAccent,
              fontSize: { xs: '1.6rem', md: '2.7rem' },
              opacity: isVisible ? 1 : 0,
              fontWeight: 600,
              animation: isVisible
                ? `${scaleIn} 1s cubic-bezier(0.23, 1, 0.32, 1) 0.5s, ${glowPulse} 3s ease-in-out 1.5s infinite`
                : 'none',
              animationFillMode: 'forwards',
              textShadow: `0 0 18px ${tint(ax.inverseAccent, 45)}`,
              letterSpacing: '0.05em',
              display: 'inline-flex',
              gap: 1,
              alignItems: 'baseline'
            }}
          >
            Tecnologia
            <Box
              component="span"
              sx={{
                color: ax.inverseFire,
                textShadow: `0 0 25px ${tint(ax.inverseFire, 55)}`,
                fontWeight: 700,
              }}
            >
              NoFire
            </Box>
          </Typography>
          <Typography
            variant="body1"
            sx={{
              color: tint(ax.inverseText, 90),
              maxWidth: '800px',
              mb: 2,
              opacity: isVisible ? 1 : 0,
              animation: `${fadeIn} 1.2s cubic-bezier(0.23, 1, 0.32, 1) 1s`,
              animationFillMode: 'forwards',
              fontSize: { xs: '1.1rem', md: '1.3rem' },
              lineHeight: 1.8,
              textShadow: `0 8px 26px ${ax.shadow}`,
              position: 'relative',
              '&::after': {
                content: '""',
                position: 'absolute',
                bottom: '-15px',
                right: 0,
                width: '70px',
                height: '3px',
                background: `linear-gradient(90deg, ${ax.inverseAccent} 0%, ${ax.inverseAccent} 100%)`,
                animation: isVisible ? `${slideIn} 1.5s ease-out 1.5s` : 'none',
                animationFillMode: 'forwards',
              }
            }}
          >
            Revolucionando a proteção contra incêndios com tecnologia inovadora.
            Nossa solução NoFire oferece um sistema avançado de prevenção e combate
            a incêndios, garantindo maior segurança e eficiência para sua empresa.
            Desenvolvido com tecnologia de ponta, o NoFire representa o futuro da
            proteção patrimonial.
          </Typography>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ xs: 'stretch', sm: 'center' }}>
            <Button
              variant="outlined"
              sx={{
                color: 'white',
                px: { xs: 4, md: 5 },
                py: { xs: 1.5, md: 2 },
                fontSize: '1.05rem',
                fontWeight: 700,
                borderRadius: 999,
                textTransform: 'none',
                boxShadow: `0 18px 40px ${tint(ax.inverseAccent, 45)}`,
                transition: 'transform 0.25s ease, box-shadow 0.25s ease',
                '&:hover': {
                  transform: 'translateY(-3px)',
                  boxShadow: `0 24px 52px ${tint(ax.inverseAccent, 55)}`,
                  backgroundImage: `linear-gradient(135deg, ${ax.inverseAccent} 0%, ${ax.inverseAccent} 100%)`,
                },
              }}
            >
              Saiba mais
            </Button>
          </Stack>
        </Box>
      </Container>
    </Box>
  );
};

export default HeroSection;