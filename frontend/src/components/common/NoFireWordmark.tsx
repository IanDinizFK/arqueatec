import React from "react";
import { Box } from "@mui/material";
import { NOFIRE_FLAME } from "../../theme/palette";

interface NoFireWordmarkProps {
  fontSize?: string | number | object;
  color?: string;
  flameHeight?: string | number;
}

/**
 * NoFireWordmark
 * Renderiza a marca "NoFire" com o "i" estilizado como a chama viva oficial da marca Arqueatec.
 *
 * Características de design:
 * - O foguinho apoia-se perfeitamente na linha de base tipográfica (baseline) como a haste do 'I'.
 * - Silhueta em "S" esguia e elegante, com a labareda secundária à direita idêntica ao logotipo oficial.
 * - Gradiente quente da chama definido em `NOFIRE_FLAME` (src/theme/palette.ts).
 * - Acessível para leitores de tela e motores de busca (mantém "NoFire" no fluxo textual).
 */
export const NoFireWordmark: React.FC<NoFireWordmarkProps> = ({
  fontSize = "inherit",
  color = "inherit",
  flameHeight = "0.96em",
}) => {
  return (
    <Box
      component="span"
      aria-label="NoFire"
      sx={{
        display: "inline-flex",
        alignItems: "baseline",
        verticalAlign: "baseline",
        fontWeight: "inherit",
        fontSize,
        color,
        lineHeight: "inherit",
        whiteSpace: "nowrap",
      }}
    >
      <span>NoF</span>

      {/* Texto semanticamente legível para leitores de tela, acessibilidade e testes */}
      <Box
        component="span"
        sx={{
          position: "absolute",
          width: "1px",
          height: "1px",
          p: 0,
          m: "-1px",
          overflow: "hidden",
          clip: "rect(0, 0, 0, 0)",
          border: 0,
          whiteSpace: "nowrap",
        }}
      >
        i
      </Box>

      {/* Foguinho estilizado posicionado exatamente como a haste do 'I' na baseline */}
      <Box
        component="span"
        aria-hidden="true"
        sx={{
          display: "inline-block",
          position: "relative",
          width: "0.40em",
          height: flameHeight,
          verticalAlign: "-0.01em",
          mx: "0.015em",
          flexShrink: 0,
        }}
      >
        <svg
          viewBox="0 0 100 230"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          style={{
            width: "100%",
            height: "100%",
            display: "block",
            overflow: "visible",
          }}
        >
          <defs>
            <linearGradient id="nofireMainFlame" x1="25" y1="230" x2="35" y2="0" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor={NOFIRE_FLAME.base} />
              <stop offset="25%" stopColor={NOFIRE_FLAME.deep} />
              <stop offset="60%" stopColor={NOFIRE_FLAME.core} />
              <stop offset="85%" stopColor={NOFIRE_FLAME.bright} />
              <stop offset="100%" stopColor={NOFIRE_FLAME.tip} />
            </linearGradient>
            <linearGradient id="nofireRightTongue" x1="55" y1="230" x2="95" y2="105" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor={NOFIRE_FLAME.base} />
              <stop offset="35%" stopColor={NOFIRE_FLAME.deep} />
              <stop offset="70%" stopColor={NOFIRE_FLAME.core} />
              <stop offset="100%" stopColor={NOFIRE_FLAME.bright} />
            </linearGradient>
          </defs>

          {/* Chama principal (corpo em S esguio que atua como o 'I') */}
          <path
            d="M 52 230
               C 32 226, 14 205, 5 168
               C -3 130, 7 88, 18 52
               C 24 34, 30 18, 32 0
               C 35 18, 47 38, 56 65
               C 67 95, 67 128, 58 158
               C 52 178, 46 198, 52 230 Z"
            fill="url(#nofireMainFlame)"
          />

          {/* Labareda secundária desgarrando à direita */}
          <path
            d="M 52 230
               C 58 208, 70 182, 84 150
               C 92 132, 97 118, 98 105
               C 95 120, 86 138, 76 154
               C 66 172, 57 195, 52 230 Z"
            fill="url(#nofireRightTongue)"
          />
        </svg>
      </Box>

      <span>re</span>
    </Box>
  );
};

export default NoFireWordmark;
