import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { FireMap } from "./FireMap";

vi.mock("../hooks/useReducedMotion", () => ({
  useReducedMotion: () => false,
}));

vi.mock("../hooks/useQueimadasQueries", () => ({
  useQueimadasEstados: () => ({
    data: { itens: [] },
    isLoading: false,
  }),
  useQueimadasMunicipios: () => ({
    data: undefined,
    isLoading: false,
  }),
  useQueimadasFocos: () => ({
    data: undefined,
    isLoading: false,
  }),
}));

describe("FireMap", () => {
  it("deve manter o host cartográfico preenchendo o contêiner independentemente da ordem do CSS", () => {
    render(<FireMap filters={{ janelaDias: 30 }} tipoTerritorio="BRASIL" />);

    expect(screen.getByTestId("fire-map-canvas-host")).toHaveStyle({
      position: "absolute",
      inset: "0",
      width: "100%",
      height: "100%",
    });
  });
});
