import Box from "@mui/material/Box";
import type { SxProps, Theme } from "@mui/material/styles";
import logo from "../../assets/logo.png";
import logoDark from "../../assets/logo-dark.png";

interface BrandLogoProps {
  alt?: string;
  width: number;
  height: number;
  sx?: SxProps<Theme>;
  loading?: "eager" | "lazy";
  fetchPriority?: "high" | "low" | "auto";
}

/** Logo Arqueatec com variante para fundo escuro, trocada conforme o modo de cor. */
export function BrandLogo({ alt = "ArqueaTec", width, height, sx, loading, fetchPriority }: BrandLogoProps) {
  const base = { width: "auto", aspectRatio: "666 / 375", display: "block" } as const;
  const sxList = Array.isArray(sx) ? sx : [sx];

  return (
    <>
      <Box
        component="img"
        src={logo}
        alt={alt}
        width={width}
        height={height}
        loading={loading}
        fetchPriority={fetchPriority}
        sx={[base, ...sxList, (theme) => theme.applyStyles("dark", { display: "none" })]}
      />
      <Box
        component="img"
        src={logoDark}
        alt=""
        aria-hidden="true"
        width={width}
        height={height}
        loading={loading}
        sx={[base, ...sxList, { display: "none" }, (theme) => theme.applyStyles("dark", { display: "block" })]}
      />
    </>
  );
}

export default BrandLogo;
