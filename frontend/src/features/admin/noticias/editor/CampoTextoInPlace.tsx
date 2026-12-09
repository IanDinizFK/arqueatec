import { useId, useState, type KeyboardEvent } from "react";
import Box from "@mui/material/Box";
import InputBase from "@mui/material/InputBase";
import { ax, FONTS } from "../../../../theme";

export interface CampoTextoInPlaceProps {
  readonly id: string;
  /** Nome do campo; vira o rótulo acessível e a etiqueta que aparece ao focar. */
  readonly rotulo: string;
  readonly valor: string;
  readonly onChange: (valor: string) => void;
  /** Limite exato de caracteres do backend; o campo não aceita mais que isso. */
  readonly limite: number;
  readonly variante: "titulo" | "resumo";
  readonly placeholder: string;
  readonly erro?: string;
}

/**
 * Título ou resumo editável no próprio lugar onde aparece no artigo (AC-027-002).
 *
 * Deve ser renderizado dentro do slot de `NoticiaArtigoView`: o campo herda fonte, tamanho,
 * peso, entrelinha, espaçamento e cor do `<h1>` ou do parágrafo de resumo do artigo, então
 * a tipografia é a mesma do site por construção (AC-027-001), sem valores copiados.
 *
 * Indicadores de edição (contorno tracejado, etiqueta, contador) só aparecem em hover/foco,
 * exceto o erro, que fica sempre visível junto ao campo.
 */
export function CampoTextoInPlace({
  id,
  rotulo,
  valor,
  onChange,
  limite,
  variante,
  placeholder,
  erro,
}: CampoTextoInPlaceProps) {
  const idContador = useId();
  const idErro = useId();
  const [focado, setFocado] = useState(false);
  const tamanho = valor.length;
  const perto = tamanho >= Math.floor(limite * 0.9);
  const mostrarContador = focado || perto;

  const aoDigitar = (texto: string) => {
    // Título e resumo são uma linha lógica: quebras viram espaço (também na colagem).
    onChange(texto.replace(/\s*[\r\n]+\s*/g, " ").slice(0, limite));
  };

  const aoTeclar = (evento: KeyboardEvent) => {
    if (evento.key === "Enter") evento.preventDefault();
  };

  const descricao = [idContador, erro ? idErro : null].filter(Boolean).join(" ");

  return (
    <Box
      component="span"
      data-variante={variante}
      sx={{
        position: "relative",
        display: "block",
        borderRadius: "4px",
        outline: erro ? `2px solid ${ax.danger}` : "2px dashed transparent",
        outlineOffset: 8,
        transition: "outline-color 120ms ease",
        "&:hover": { outlineColor: erro ? ax.danger : ax.accentSolid },
        "&:focus-within": { outline: `2px solid ${erro ? ax.danger : ax.accentSolid}` },
        "&:hover .campo-etiqueta, &:focus-within .campo-etiqueta": { opacity: 1 },
      }}
    >
      <InputBase
        id={id}
        multiline
        fullWidth
        value={valor}
        placeholder={placeholder}
        onChange={(evento) => aoDigitar(evento.target.value)}
        onKeyDown={aoTeclar}
        onFocus={() => setFocado(true)}
        onBlur={() => setFocado(false)}
        error={Boolean(erro)}
        // Elementos de frase: o campo vive dentro de <h1> e <p>, que não aceitam <div>.
        slots={{ root: "span" }}
        slotProps={{
          input: {
            maxLength: limite,
            "aria-label": rotulo,
            "aria-describedby": descricao,
            "aria-invalid": erro ? true : undefined,
          },
        }}
        sx={{
          p: 0,
          display: "block",
          font: "inherit",
          color: "inherit",
          letterSpacing: "inherit",
          lineHeight: "inherit",
          textWrap: "inherit",
          "& .MuiInputBase-input": {
            p: 0,
            font: "inherit",
            color: "inherit",
            letterSpacing: "inherit",
            lineHeight: "inherit",
            textWrap: "inherit",
            textAlign: "inherit",
            overflowWrap: "anywhere",
            caretColor: "currentColor",
            "&::placeholder": { color: "inherit", opacity: 0.6 },
          },
        }}
      />

      <Box
        component="span"
        aria-hidden="true"
        className="campo-etiqueta"
        sx={{
          position: "absolute",
          left: 0,
          top: -20,
          px: 1,
          borderRadius: "4px",
          bgcolor: erro ? ax.danger : ax.accentSolid,
          color: erro ? ax.surface : ax.onAccent,
          fontFamily: FONTS.body,
          fontSize: "0.75rem",
          fontWeight: 800,
          lineHeight: "20px",
          letterSpacing: 0,
          whiteSpace: "nowrap",
          pointerEvents: "none",
          opacity: 0,
          transition: "opacity 120ms ease",
        }}
      >
        {rotulo}
      </Box>

      <Box
        id={idContador}
        component="span"
        className="campo-contador"
        sx={
          mostrarContador
            ? {
                position: "absolute",
                right: 0,
                bottom: -20,
                px: 1,
                borderRadius: "4px",
                bgcolor: ax.surface,
                color: tamanho >= limite ? ax.danger : ax.textMuted,
                fontFamily: FONTS.body,
                fontSize: "0.75rem",
                fontWeight: 700,
                lineHeight: "20px",
                letterSpacing: 0,
                fontVariantNumeric: "tabular-nums",
                pointerEvents: "none",
              }
            : {
                position: "absolute",
                width: "1px",
                height: "1px",
                m: "-1px",
                overflow: "hidden",
                clip: "rect(0 0 0 0)",
                whiteSpace: "nowrap",
              }
        }
      >
        {`${tamanho}/${limite}`}
        <Box component="span" sx={{ position: "absolute", width: "1px", height: "1px", overflow: "hidden", clip: "rect(0 0 0 0)" }}>
          {" caracteres"}
        </Box>
      </Box>

      {erro && (
        <Box
          id={idErro}
          component="span"
          role="alert"
          sx={{
            display: "block",
            mt: 2,
            px: 1,
            py: 0.5,
            borderRadius: "4px",
            bgcolor: ax.surface,
            color: ax.danger,
            fontFamily: FONTS.body,
            fontSize: "0.875rem",
            fontWeight: 700,
            lineHeight: 1.4,
            letterSpacing: 0,
            textAlign: "left",
            textWrap: "wrap",
          }}
        >
          {erro}
        </Box>
      )}
    </Box>
  );
}
