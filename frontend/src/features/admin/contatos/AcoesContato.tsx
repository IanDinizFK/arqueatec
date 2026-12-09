import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import MailOutlineIcon from "@mui/icons-material/MailOutline";
import WhatsAppIcon from "@mui/icons-material/WhatsApp";
import { ax } from "../../../theme";
import { montarMailto } from "./links";
import { linkWhatsApp } from "./telefone";

interface Props {
  readonly protocolo: string;
  readonly email: string | null;
  readonly telefone: string | null;
  readonly anonimizado: boolean;
}

const botaoSx = {
  minHeight: 44,
  fontWeight: 800,
  color: ax.text,
  borderColor: ax.borderStrong,
  justifyContent: "flex-start",
} as const;

/** Atalhos para responder pelo canal do solicitante (AC-028-006). Ocultos para anonimizados. */
export function AcoesContato({ protocolo, email, telefone, anonimizado }: Props) {
  if (anonimizado) return null;
  const mailto = email ? montarMailto(email, protocolo) : null;
  const whatsapp = linkWhatsApp(telefone);
  if (!mailto && !whatsapp) return null;

  return (
    <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1.5 }}>
      {mailto && (
        <Button
          component="a"
          href={mailto}
          target="_blank"
          rel="noopener noreferrer"
          variant="outlined"
          startIcon={<MailOutlineIcon aria-hidden="true" />}
          sx={botaoSx}
        >
          Responder por e-mail
        </Button>
      )}
      {whatsapp && (
        <Button
          component="a"
          href={whatsapp}
          target="_blank"
          rel="noopener noreferrer"
          variant="outlined"
          startIcon={<WhatsAppIcon aria-hidden="true" />}
          sx={botaoSx}
        >
          WhatsApp
        </Button>
      )}
    </Box>
  );
}
