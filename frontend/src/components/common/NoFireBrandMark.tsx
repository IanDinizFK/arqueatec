import React from "react";
import { Box } from "@mui/material";
import { BRAND, FONTS, NOFIRE_FLAME } from "../../theme/palette";

interface NoFireBrandMarkProps {
  variant?: "inline" | "stacked";
  height?: number | string | object;
  className?: string;
}

/**
 * NoFireBrandMark
 * Componente oficial de identidade visual da marca NoFire.
 *
 * Suporta duas variantes:
 * 1. "inline" (Opção B - Padrão Horizontal em Caixa Alta):
 *    Wordmark em uma única linha com 'NO' e 'FIRE' em caixa alta ultra-bold (Black 900),
 *    onde o 'I' é substituído pelo foguinho vetorizado esguio perfeitamente ancorado na baseline.
 * 2. "stacked":
 *    Lockup empilhado em 2 linhas com 'NO' superior e 'FIRE' inferior, onde a chama
 *    sobe da base do 'I' e penetra organicamente entre o 'N' e o 'O'.
 */
export const NoFireBrandMark: React.FC<NoFireBrandMarkProps> = ({
  variant = "inline",
  height = 56,
}) => {
  if (variant === "stacked") {
    return (
      <Box
        component="span"
        aria-label="NoFire"
        sx={{
          display: "inline-block",
          height,
          verticalAlign: "middle",
          lineHeight: 0,
          flexShrink: 0,
        }}
      >
        {/* Texto acessível oculto para leitores de tela e testes */}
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
          NoFire
        </Box>

        <svg
          viewBox="0 0 160 132"
          height="100%"
          style={{ width: "auto", display: "block", overflow: "visible" }}
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="stackedFlameMain" x1="58" y1="230" x2="35" y2="0" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor={NOFIRE_FLAME.base} />
              <stop offset="25%" stopColor={NOFIRE_FLAME.deep} />
              <stop offset="60%" stopColor={NOFIRE_FLAME.core} />
              <stop offset="85%" stopColor={NOFIRE_FLAME.bright} />
              <stop offset="100%" stopColor={NOFIRE_FLAME.tip} />
            </linearGradient>
            <linearGradient id="stackedFlameRight" x1="55" y1="230" x2="95" y2="105" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor={NOFIRE_FLAME.base} />
              <stop offset="35%" stopColor={NOFIRE_FLAME.deep} />
              <stop offset="70%" stopColor={NOFIRE_FLAME.core} />
              <stop offset="100%" stopColor={NOFIRE_FLAME.bright} />
            </linearGradient>
          </defs>

          {/* Linha Superior: NO */}
          <text
            x="34"
            y="56"
            fontFamily={FONTS.body}
            fontWeight="900"
            fontSize="62"
            fill={BRAND.branco}
            letterSpacing="2"
          >
            NO
          </text>

          {/* Linha Inferior: Letra F */}
          <text
            x="4"
            y="126"
            fontFamily={FONTS.body}
            fontWeight="900"
            fontSize="58"
            fill={BRAND.branco}
          >
            F
          </text>

          {/* Foguinho subindo da base do FIRE até o espaço entre N e O */}
          <g transform="translate(46, 46) scale(0.39, 0.35)">
            <path
              d="M 52 230
                 C 32 226, 14 205, 5 168
                 C -3 130, 7 88, 18 52
                 C 24 34, 30 18, 32 0
                 C 35 18, 47 38, 56 65
                 C 67 95, 67 128, 58 158
                 C 52 178, 46 198, 52 230 Z"
              fill="url(#stackedFlameMain)"
            />
            <path
              d="M 52 230
                 C 58 208, 70 182, 84 150
                 C 92 132, 97 118, 98 105
                 C 95 120, 86 138, 76 154
                 C 66 172, 57 195, 52 230 Z"
              fill="url(#stackedFlameRight)"
            />
          </g>

          {/* Linha Inferior: Letras RE */}
          <text
            x="80"
            y="126"
            fontFamily={FONTS.body}
            fontWeight="900"
            fontSize="58"
            fill={BRAND.branco}
            letterSpacing="1"
          >
            RE
          </text>
        </svg>
      </Box>
    );
  }

  // Variante "inline" (Opção B): NO F🔥RE horizontal em caixa alta
  return (
    <Box
      component="span"
      aria-label="NoFire"
      sx={{
        display: "inline-flex",
        alignItems: "baseline",
        verticalAlign: "baseline",
        fontWeight: 900,
        whiteSpace: "nowrap",
      }}
    >
      {/* Texto semanticamente legível para leitores de tela e testes */}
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
        NoFire
      </Box>

      {/* Renderização visual horizontal com peso Black 900 e foguinho ancorado na baseline */}
      <Box
        component="span"
        aria-hidden="true"
        sx={{
          display: "inline-flex",
          alignItems: "baseline",
          fontWeight: 900,
          letterSpacing: "0.015em",
        }}
      >
        <span>NO</span>
        <Box component="span" sx={{ width: "0.10em" }} />
        <span>F</span>
        <Box
          component="span"
          sx={{
            display: "inline-block",
            position: "relative",
            width: "0.92em",
            height: "1.42em",
            verticalAlign: "-0.28em",
            mx: "-0.08em",
            flexShrink: 0,
          }}
        >
          <svg
            viewBox="17 4 66 131"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            style={{ width: "100%", height: "100%", display: "block", overflow: "visible" }}
          >
            <defs>
              <linearGradient id="inlineFlameGrad" x1="0" y1="0" x2="0.85" y2="1">
                <stop offset="0%" stopColor={NOFIRE_FLAME.bright} />
                <stop offset="48%" stopColor={NOFIRE_FLAME.core} />
                <stop offset="100%" stopColor={NOFIRE_FLAME.deep} />
              </linearGradient>
            </defs>
            {/* Chama principal */}
            <path
              fill="url(#inlineFlameGrad)"
              d="M49.2 8
                 C53.8 17.8 66.7 27.0 69.8 42.6
                 C73.1 59.0 65.1 72.7 57.2 83.6
                 C50.7 92.5 44.6 101.0 45.8 114.6
                 C46.4 121.8 49.5 128.3 53.4 133.2
                 C42.4 127.6 31.4 119.9 25.8 110.3
                 C18.7 98.0 18.9 86.1 24.4 75.2
                 C29.5 65.0 36.8 58.1 40.8 48.5
                 C45.8 36.5 45.9 23.1 49.2 8 Z"
            />
            {/* Língua secundária */}
            <path
              fill="url(#inlineFlameGrad)"
              d="M69.0 65.5
                 C74.4 72.2 80.0 80.2 80.6 90.2
                 C81.4 102.8 74.8 111.1 67.3 117.5
                 C61.3 122.6 58.4 127.3 57.2 134.0
                 C52.9 128.9 50.3 122.2 50.9 115.2
                 C51.7 106.2 56.9 99.6 62.0 93.3
                 C67.6 86.4 69.4 78.6 69.0 65.5 Z"
            />
          </svg>
        </Box>
        <span>RE</span>
      </Box>
    </Box>
  );
};

export default NoFireBrandMark;
