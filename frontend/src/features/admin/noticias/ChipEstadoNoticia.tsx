import Box from "@mui/material/Box";
import { ax } from "../../../theme";
import type { EstadoEditorial } from "./api";

const ROTULO: Readonly<Record<EstadoEditorial, string>> = {
  RASCUNHO: "Rascunho",
  PUBLICADO: "Publicada",
  ARQUIVADO: "Arquivada",
};

const base = {
  display: "inline-flex",
  alignItems: "center",
  gap: 0.75,
  px: 1,
  minHeight: 24,
  borderRadius: 999,
  border: "1px solid",
  fontSize: "0.8125rem",
  fontWeight: 700,
  lineHeight: 1.2,
  whiteSpace: "nowrap",
} as const;

/**
 * Estado editorial da notícia. Laranja é reservado ao que está no ar ("Publicada");
 * rascunho é neutro e arquivada é discreta. O ponto e o texto dizem o estado, a cor só reforça.
 */
export function ChipEstadoNoticia({ estado }: { readonly estado: EstadoEditorial }) {
  const estilo =
    estado === "PUBLICADO"
      ? { bgcolor: ax.fireTint, borderColor: ax.fireText, color: ax.fireText }
      : estado === "RASCUNHO"
        ? { bgcolor: ax.surfaceSunken, borderColor: ax.borderStrong, color: ax.text }
        : { bgcolor: "transparent", borderColor: ax.border, color: ax.textSubtle };
  const ponto = estado === "PUBLICADO" ? ax.fireSolid : estado === "RASCUNHO" ? ax.textMuted : ax.textSubtle;
  return (
    <Box component="span" data-estado={estado} sx={{ ...base, ...estilo }}>
      <Box
        component="span"
        aria-hidden="true"
        sx={{
          width: 8,
          height: 8,
          borderRadius: "50%",
          flexShrink: 0,
          bgcolor: estado === "ARQUIVADO" ? "transparent" : ponto,
          border: estado === "ARQUIVADO" ? `1.5px solid ${ponto}` : "none",
        }}
      />
      {ROTULO[estado]}
    </Box>
  );
}
