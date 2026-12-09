import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { EstadoSessao } from "./session";
import { destinoSeguro } from "./destino";
import { RequireAdmin } from "./RequireAdmin";

let sessaoAtual: EstadoSessao = { status: "carregando" };

vi.mock("./useAuth", () => ({
  useAuth: () => ({ sessao: sessaoAtual, login: vi.fn(), logout: vi.fn() }),
}));

function LocalizacaoAtual() {
  const { pathname, search } = useLocation();
  return <p data-testid="local">{`${pathname}${search}`}</p>;
}

function renderizar(rota: string) {
  return render(
    <MemoryRouter initialEntries={[rota]}>
      <Routes>
        <Route path="/admin/login" element={<LocalizacaoAtual />} />
        <Route
          path="/admin/*"
          element={
            <RequireAdmin>
              <p>Conteúdo protegido</p>
            </RequireAdmin>
          }
        />
      </Routes>
    </MemoryRouter>,
  );
}

describe("RequireAdmin", () => {
  beforeEach(() => {
    sessaoAtual = { status: "carregando" };
  });

  it("mostra estado de carregamento acessível e não renderiza o conteúdo enquanto verifica a sessão", () => {
    renderizar("/admin/noticias");

    expect(screen.getByRole("status", { name: "Verificando sua sessão" })).toBeInTheDocument();
    expect(screen.queryByText("Conteúdo protegido")).not.toBeInTheDocument();
  });

  it("redireciona anônimos para /admin/login com o destino codificado", () => {
    sessaoAtual = { status: "anonimo" };

    renderizar("/admin/noticias?estado=RASCUNHO");

    expect(screen.queryByText("Conteúdo protegido")).not.toBeInTheDocument();
    expect(screen.getByTestId("local")).toHaveTextContent(
      `/admin/login?destino=${encodeURIComponent("/admin/noticias?estado=RASCUNHO")}`,
    );
  });

  it("renderiza o conteúdo quando autenticado", () => {
    sessaoAtual = { status: "autenticado", usuario: { publicId: "u1", roles: ["ADMIN"] } };

    renderizar("/admin");

    expect(screen.getByText("Conteúdo protegido")).toBeInTheDocument();
  });
});

describe("destinoSeguro", () => {
  it.each([
    ["/admin", "/admin"],
    ["/admin/noticias", "/admin/noticias"],
    ["/admin/noticias?estado=RASCUNHO", "/admin/noticias?estado=RASCUNHO"],
  ])("aceita %s", (entrada, esperado) => {
    expect(destinoSeguro(entrada)).toBe(esperado);
  });

  it.each([
    ["//evil.example"],
    ["https://evil.example/admin"],
    ["/noticias"],
    ["/admin//evil.example"],
    ["/admin\\evil"],
    ["javascript:alert(1)"],
    [""],
    [null],
    [undefined],
  ])("rejeita %s e cai em /admin", (entrada) => {
    expect(destinoSeguro(entrada)).toBe("/admin");
  });
});
