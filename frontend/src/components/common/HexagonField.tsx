import Box from "@mui/material/Box";
import { ax, tint } from "../../theme";

type Hexagon = { cx: number; cy: number; r: number };

/** Pontos de um hexágono com vértice para cima (referência: estrutura molecular / colmeia). */
const hexPoints = ({ cx, cy, r }: Hexagon): string => {
  const w = (Math.sqrt(3) / 2) * r;
  return [
    [cx, cy - r],
    [cx + w, cy - r / 2],
    [cx + w, cy + r / 2],
    [cx, cy + r],
    [cx - w, cy + r / 2],
    [cx - w, cy - r / 2],
  ]
    .map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`)
    .join(" ");
};

const LEFT: Hexagon[] = [
  { cx: 70, cy: 130, r: 120 },
  { cx: 160, cy: 335, r: 110 },
];

const RIGHT: Hexagon[] = [
  { cx: 120, cy: 175, r: 110 },
  { cx: 220, cy: 5, r: 90 },
  { cx: 300, cy: 175, r: 110 },
];

interface ClusterProps {
  hexagons: Hexagon[];
  side: "left" | "right";
}

function Cluster({ hexagons, side }: ClusterProps) {
  return (
    <Box
      component="svg"
      viewBox="0 0 280 320"
      aria-hidden="true"
      focusable="false"
      sx={{
        position: "absolute",
        width: { xs: 150, sm: 200, md: 260 },
        height: "auto",
        pointerEvents: "none",
        filter: `drop-shadow(0 0 14px ${tint(ax.inverseFire, 45)})`,
        ...(side === "left" ? { left: 0, bottom: 0 } : { right: 0, top: 0 }),
      }}
    >
      {hexagons.map((hex) => (
        <polygon
          key={`${hex.cx}-${hex.cy}`}
          points={hexPoints(hex)}
          style={{ fill: "none", stroke: tint(ax.inverseFire, 60), strokeWidth: 6, strokeLinejoin: "round" }}
        />
      ))}
    </Box>
  );
}

/** Hexágonos decorativos em laranja NoFire nos cantos do hero (mockup oficial). */
export function HexagonField() {
  return (
    <>
      <Cluster hexagons={LEFT} side="left" />
      <Cluster hexagons={RIGHT} side="right" />
    </>
  );
}

export default HexagonField;
