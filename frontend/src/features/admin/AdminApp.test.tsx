import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import AdminApp from "./AdminApp";
import { __resetSessaoParaTestes } from "./auth/session";

function resposta(corpo: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: new Headers({ "content-type": "application/json" }),
    json: async () => corpo,
  } as unknown as Response;
}

function renderizar(rota: string) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[rota]}>
        <Routes>
          <Route path="/admin/*" element={<AdminApp />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe("AdminApp", () => {
  const fetchOriginal = globalThis.fetch;
  const locksDescriptor = Object.getOwnPropertyDescriptor(navigator, "locks");

  beforeEach(() => {
    __resetSessaoParaTestes();
    Object.defineProperty(navigator, "locks", { value: undefined, configurable: true });
    globalThis.fetch = vi.fn();
  });

  afterEach(() => {
    __resetSessaoParaTestes();
    globalThis.fetch = fetchOriginal;
    if (locksDescriptor) {
      Object.defineProperty(navigator, "locks", locksDescriptor);
    } else {
      Reflect.deleteProperty(navigator, "locks");
    }
    vi.restoreAllMocks();
  });

  it("sem sessão, uma rota protegida leva ao login e nada administrativo é buscado", async () => {
    vi.mocked(globalThis.fetch).mockResolvedValue(resposta({ code: "AUTHENTICATION_FAILED" }, 401));

    renderizar("/admin/noticias");

    expect(await screen.findByRole("heading", { level: 1, name: "Entrar no painel" })).toBeInTheDocument();
    const urls = vi.mocked(globalThis.fetch).mock.calls.map(([url]) => String(url));
    expect(urls).toHaveLength(1);
    expect(urls[0]).toContain("/auth/refresh");
    expect(urls.some((url) => url.includes("/admin/"))).toBe(false);
  });

  it("usa tema claro no painel e restaura a preferência anterior ao sair", () => {
    document.documentElement.setAttribute("data-theme", "dark");
    vi.mocked(globalThis.fetch).mockResolvedValue(resposta({ code: "AUTHENTICATION_FAILED" }, 401));
    const { unmount } = renderizar("/admin/login");

    expect(document.documentElement).toHaveAttribute("data-theme", "light");
    unmount();
    expect(document.documentElement).toHaveAttribute("data-theme", "dark");
    document.documentElement.removeAttribute("data-theme");
  });

  it("com sessão restaurada pelo cookie, mostra o shell e a página inicial", async () => {
    vi.mocked(globalThis.fetch).mockImplementation(async (entrada) => {
      const url = String(entrada);
      if (url.includes("/auth/refresh")) {
        return resposta({
          accessToken: "tok-teste",
          accessTokenExpiresAt: new Date(Date.now() + 15 * 60_000).toISOString(),
          usuario: { publicId: "u1", roles: ["ADMIN"] },
        });
      }
      return resposta({ content: [], page: 0, size: 1, totalElements: 0, totalPages: 0, first: true, last: true });
    });

    renderizar("/admin");

    expect(await screen.findByRole("heading", { level: 1, name: "Início" })).toBeInTheDocument();
    expect(screen.getByRole("main")).toHaveAttribute("id", "admin-main");
  });

  it("endereços desconhecidos dentro do painel mostram estado vazio neutro", async () => {
    vi.mocked(globalThis.fetch).mockResolvedValue(
      resposta({
        accessToken: "tok-teste",
        accessTokenExpiresAt: new Date(Date.now() + 15 * 60_000).toISOString(),
        usuario: { publicId: "u1", roles: ["ADMIN"] },
      }),
    );

    renderizar("/admin/inexistente");

    expect(await screen.findByRole("heading", { level: 1, name: "Página não encontrada" })).toBeInTheDocument();
  });
});
