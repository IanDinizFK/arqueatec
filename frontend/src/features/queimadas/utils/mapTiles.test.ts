import { describe, expect, it } from "vitest";
import { calcularTilesDoViewport } from "./mapTiles";

describe("calcularTilesDoViewport", () => {
  it("gera as mesmas chaves para movimentos dentro dos mesmos tiles", () => {
    const primeiraVisao = calcularTilesDoViewport("-38.20,-8.00,-35.20,-6.10", 7);
    const segundaVisao = calcularTilesDoViewport("-38.10,-7.90,-35.10,-6.00", 7);

    const chavesPrimeira = primeiraVisao.map(({ z, x, y }) => `${z}/${x}/${y}`);
    const chavesSegunda = segundaVisao.map(({ z, x, y }) => `${z}/${x}/${y}`);
    expect(chavesSegunda).toEqual(chavesPrimeira);
  });

  it("limita o número de consultas para viewports amplos", () => {
    const tiles = calcularTilesDoViewport("-74.0,-34.0,-34.0,6.0", 8);

    expect(tiles.length).toBeGreaterThan(0);
    expect(tiles.length).toBeLessThanOrEqual(8);
    expect(new Set(tiles.map((tile) => tile.bbox)).size).toBe(tiles.length);
  });

  it("rejeita bounding boxes inválidos", () => {
    expect(calcularTilesDoViewport("bbox-invalido", 7)).toEqual([]);
    expect(calcularTilesDoViewport("-35,-6,-38,-8", 7)).toEqual([]);
  });
});
