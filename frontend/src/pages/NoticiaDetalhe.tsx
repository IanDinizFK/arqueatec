import React from "react";
import { useParams } from "react-router-dom";
import { Alert, Box, Button, Container, Skeleton, Stack } from "@mui/material";
import NotFound from "./NotFound";
import { useI18n } from "../i18n/useI18n";
import { ax } from "../theme";
import { ApiClientError } from "../lib/api";
import { useNoticia } from "../features/noticias/hooks";
import { NoticiaArtigoView } from "../features/noticias/components/NoticiaArtigoView";
import { NoticiasRelacionadas } from "../features/noticias/components/NoticiasRelacionadas";

/** Reserva a área do cabeçalho do artigo enquanto a notícia carrega (evita deslocamento de layout). */
const NoticiaCarregando: React.FC<{ rotulo: string }> = ({ rotulo }) => (
  <Box role="status" aria-live="polite" aria-busy="true" aria-label={rotulo} sx={{ bgcolor: ax.bgAlt }}>
    <Box sx={{ bgcolor: ax.inverseBg, py: { xs: 5, sm: 7, md: 10 } }}>
      <Container maxWidth="lg">
        <Stack spacing={2.5} sx={{ minHeight: { xs: 320, md: 520 } }}>
          <Skeleton variant="rounded" width={140} height={32} sx={{ bgcolor: ax.inverseSurface }} />
          <Skeleton variant="rounded" height={72} sx={{ maxWidth: 700, bgcolor: ax.inverseSurface }} />
          <Skeleton variant="rounded" height={48} sx={{ maxWidth: 650, bgcolor: ax.inverseSurface }} />
        </Stack>
      </Container>
    </Box>
    <Container maxWidth="lg" sx={{ py: { xs: 7, md: 11 } }}>
      <Stack spacing={2} sx={{ maxWidth: 720, minHeight: 240, mx: "auto" }}>
        <Skeleton variant="text" height={28} />
        <Skeleton variant="text" height={28} />
        <Skeleton variant="text" height={28} width="80%" />
      </Stack>
    </Container>
  </Box>
);

const NoticiaDetalhe: React.FC = () => {
  const { t } = useI18n();
  const { slug } = useParams<{ slug: string }>();
  const { data: noticia, error, isPending, isError, refetch } = useNoticia(slug);

  if (isPending) {
    return <NoticiaCarregando rotulo={t("news.loading")} />;
  }

  if (isError) {
    if (error instanceof ApiClientError && error.status === 404) {
      return <NotFound />;
    }
    return (
      <Container maxWidth="md" sx={{ py: { xs: 8, md: 12 }, minHeight: "50vh" }}>
        <Alert
          severity="error"
          role="status"
          action={
            <Button color="inherit" size="small" onClick={() => void refetch()} sx={{ minHeight: 44 }}>
              {t("common.retry")}
            </Button>
          }
        >
          {t("news.loadError")}
        </Alert>
      </Container>
    );
  }

  return <NoticiaArtigoView noticia={noticia} relacionadas={<NoticiasRelacionadas slug={noticia.slug} />} />;
};

export default NoticiaDetalhe;
