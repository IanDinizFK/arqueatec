import React from "react";
import { Box, Container, Typography, Stack } from "@mui/material";
import useReveal from "../hooks/useReveal";

interface SobreSectionProps {
    title?: string;
    subtitle?: string;
    videoUrl?: string;
}



const SobreSection: React.FC<SobreSectionProps> = ({
    title = "Quem Somos",
    subtitle = "Transformando ciência em tecnologia aplicada ao agronegócio e meio ambiente.",
}) => {
    const [fallback, setFallback] = React.useState(false);
    const { ref, isVisible } = useReveal<HTMLDivElement>({ threshold: 0.25 });

    return (
        <Box
            ref={ref}
            component="section"
            sx={{
                py: { xs: 6, md: 10 },
                width: "100%",
                opacity: isVisible ? 1 : 0,
                transform: isVisible ? "translateY(0)" : "translateY(60px)",
                transition: "opacity 0.85s ease, transform 0.85s ease",
            }}
        >
            <Container
                maxWidth="xl"
                disableGutters
                sx={{
                    px: { xs: 2, sm: 3, md: 6 },
                    transition: "transform 0.9s ease, opacity 0.9s ease",
                    transform: isVisible ? "scale(1)" : "scale(0.97)",
                    opacity: isVisible ? 1 : 0.6,
                }}
            >
                <Box
                    sx={{
                        width: "100%",
                        borderRadius: 2,
                        overflow: "hidden",
                        boxShadow: 2,
                        mb: { xs: 4, md: 6 },
                        bgcolor: "grey.100",
                        transition: "transform 0.9s ease, opacity 0.9s ease",
                        transform: isVisible ? "translateY(0)" : "translateY(40px)",
                        opacity: isVisible ? 1 : 0,
                    }}
                >

                    <iframe
                        src="https://www.youtube.com/embed/sdhJUw9-i0g?si=wVkQwjMxuPngIpMW"
                        title="Vídeo institucional"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                        allowFullScreen
                        referrerPolicy="strict-origin-when-cross-origin"
                        style={{
                            width: "100%",
                            aspectRatio: "16 / 9",
                            border: 0,
                            display: "block",
                        }}
                        onError={() => setFallback(true)}
                    />

                    {fallback && (
                        <Box
                            sx={{
                                width: "100%",
                                aspectRatio: "16 / 9",
                                display: "grid",
                                placeItems: "center",
                                bgcolor: "grey.100",
                            }}
                        >
                        </Box>
                    )}
                </Box>

                <Stack spacing={1.5} alignItems="center" textAlign="center">
                    <Typography variant="overline" color="primary.main" sx={{ fontWeight: 800, letterSpacing: 1 }}>
                        SOBRE A ARQUEATEC
                    </Typography>
                    <Typography variant="h4" sx={{ fontWeight: 800 }}>
                        {title}
                    </Typography>
                    <Typography variant="body1" color="text.secondary" sx={{ maxWidth: 900 }}>
                        {subtitle}
                    </Typography>
                    <Box sx={{ width: 64, height: 3, bgcolor: "primary.main", borderRadius: 1, mt: 0.5 }} />
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 1, maxWidth: 900 }}>
                        Pesquisa, desenvolvimento e inovação guiados por dados e resultados. Atuamos em parceria com universidades
                        e empresas para entregar soluções escaláveis, seguras e com impacto real no campo.
                    </Typography>
                </Stack>
            </Container>
        </Box>
    );
};

export default SobreSection;