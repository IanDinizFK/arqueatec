import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { FireMap } from "./FireMap";

const focosQueryState = vi.hoisted(() => ({
  isLoading: false,
  isFetching: false,
  isError: false,
  refetch: vi.fn(),
}));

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
    ...focosQueryState,
  }),
}));

describe("FireMap", () => {
  beforeEach(() => {
    focosQueryState.isLoading = false;
    focosQueryState.isFetching = false;
    focosQueryState.isError = false;
    focosQueryState.refetch.mockReset();
  });

  it("deve manter o host cartográfico preenchendo o contêiner independentemente da ordem do CSS", () => {
    render(<FireMap filters={{ janelaDias: 30 }} tipoTerritorio="BRASIL" />);

    expect(screen.getByTestId("fire-map-canvas-host")).toHaveStyle({
      position: "absolute",
      inset: "0",
      width: "100%",
      height: "100%",
    });
  });

  it("informa quando os focos da região estão sendo atualizados", () => {
    focosQueryState.isFetching = true;

    render(<FireMap filters={{ janelaDias: 30, estadoId: "25" }} tipoTerritorio="ESTADO" />);

    expect(screen.getByText("Atualizando esta região…")).toHaveAttribute("role", "status");
  });
});
