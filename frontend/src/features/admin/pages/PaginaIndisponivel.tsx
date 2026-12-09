import { Link as RouterLink } from "react-router-dom";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import { ax, FONTS } from "../../../theme";

interface PaginaIndisponivelProps {
  readonly titulo: string;
  readonly mensagem?: string;
}

/**
 * Estado vazio neutro para áreas do painel cujas telas chegam em outras specs
 * (notícias: 027; contatos: 028) e para endereços inexistentes dentro do painel.
 */
export default function PaginaIndisponivel({
  titulo,
  mensagem = "Esta área ainda não está disponível.",
}: PaginaIndisponivelProps) {
  return (
    <>
      <Typography
        component="h1"
        sx={{ fontFamily: FONTS.heading, fontWeight: 700, fontSize: "1.75rem", lineHeight: 1.25, mb: 3 }}
      >
        {titulo}
      </Typography>
      <Box
        sx={{
          p: 3,
          bgcolor: ax.surface,
          border: `1px dashed ${ax.borderStrong}`,
          borderRadius: 1.5,
          maxWidth: 560,
        }}
      >
        <Typography sx={{ mb: 2 }}>{mensagem}</Typography>
        <Button
          component={RouterLink}
          to="/admin"
          variant="outlined"
          sx={{ minHeight: 44, color: ax.text, borderColor: ax.borderStrong }}
        >
          Voltar ao início
        </Button>
      </Box>
    </>
  );
}
