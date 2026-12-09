import { useEffect } from "react";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AdminLayout } from "./AdminLayout";
import { useDefinirContatosNovos } from "./contadores";

const logoutMock = vi.fn<() => Promise<void>>();

vi.mock("./auth/useAuth", () => ({
  useAuth: () => ({ sessao: { status: "autenticado", usuario: { publicId: "u1", roles: ["ADMIN"] } }, logout: logoutMock, login: vi.fn() }),
}));

function PaginaContatos() {
  const definir = useDefinirContatosNovos();
  useEffect(() => {
    definir(4);
    return () => definir(undefined);
  }, [definir]);
  return <h1>Contatos da página</h1>;
}

function renderizar(rota = "/admin", contadorContatos?: number) {
  return render(
    <MemoryRouter initialEntries={[rota]}>
      <Routes>
        <Route path="/admin/login" element={<h1>Tela de login</h1>} />
        <Route path="/admin" element={<AdminLayout contadorContatos={contadorContatos} />}>
          <Route index element={<h1>Início da página</h1>} />
          <Route path="noticias" element={<h1>Notícias da página</h1>} />
          <Route path="contatos" element={<PaginaContatos />} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

function simularDesktop(ativo: boolean): void {
  window.matchMedia = ((consulta: string) => ({
    matches: ativo && consulta.includes("min-width:1024px"),
    media: consulta,
    onchange: null,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    addListener: () => undefined,
    removeListener: () => undefined,
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia;
}

describe("AdminLayout", () => {
  const matchMediaOriginal = window.matchMedia;

  beforeEach(() => {
    logoutMock.mockReset();
    logoutMock.mockResolvedValue(undefined);
    simularDesktop(true);
  });

  afterEach(() => {
    window.matchMedia = matchMediaOriginal;
    document.head.querySelectorAll('meta[name="robots"]').forEach((meta) => meta.remove());
  });

  describe("desktop (>= 1024 px)", () => {
    it("expõe landmarks, menu com os três itens e a página atual no conteúdo", () => {
      renderizar("/admin");

      const nav = screen.getByRole("navigation", { name: "Menu do painel" });
      expect(within(nav).getAllByRole("link").map((l) => l.textContent)).toEqual(["Início", "Notícias", "Contatos"]);
      expect(screen.getByRole("main")).toHaveAttribute("id", "admin-main");
      expect(within(screen.getByRole("main")).getByRole("heading", { level: 1, name: "Início da página" })).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Abrir menu" })).not.toBeInTheDocument();
    });

    it("marca somente o item ativo com aria-current=page", () => {
      renderizar("/admin/noticias");

      expect(screen.getByRole("link", { name: "Notícias" })).toHaveAttribute("aria-current", "page");
      expect(screen.getByRole("link", { name: "Início" })).not.toHaveAttribute("aria-current");
      expect(screen.getByRole("link", { name: "Contatos" })).not.toHaveAttribute("aria-current");
    });

    it("navega ao clicar em um item do menu", async () => {
      const user = userEvent.setup();
      renderizar("/admin");

      await user.click(screen.getByRole("link", { name: "Notícias" }));

      expect(screen.getByRole("heading", { level: 1, name: "Notícias da página" })).toBeInTheDocument();
      expect(screen.getByRole("link", { name: "Notícias" })).toHaveAttribute("aria-current", "page");
    });

    it("anuncia a quantidade de contatos novos recebida por prop", () => {
      renderizar("/admin", 3);

      expect(screen.getByRole("link", { name: "Contatos, 3 novos" })).toBeInTheDocument();
    });

    it("usa o singular para um contato novo e omite a contagem quando zero", () => {
      const { unmount } = renderizar("/admin", 1);
      expect(screen.getByRole("link", { name: "Contatos, 1 novo" })).toBeInTheDocument();
      unmount();

      renderizar("/admin", 0);
      expect(screen.getByRole("link", { name: "Contatos" })).toBeInTheDocument();
    });

    it("aceita a contagem definida por uma página do painel", async () => {
      renderizar("/admin/contatos");

      expect(await screen.findByRole("link", { name: "Contatos, 4 novos" })).toBeInTheDocument();
    });

    it("Sair encerra a sessão e leva para /admin/login", async () => {
      const user = userEvent.setup();
      renderizar("/admin");

      await user.click(screen.getByRole("button", { name: "Sair" }));

      expect(logoutMock).toHaveBeenCalledTimes(1);
      expect(await screen.findByRole("heading", { name: "Tela de login" })).toBeInTheDocument();
    });

    it("o link de salto é o primeiro item da tabulação e leva o foco ao conteúdo", async () => {
      const user = userEvent.setup();
      renderizar("/admin");

      await user.tab();
      const salto = screen.getByRole("link", { name: "Ir para o conteúdo" });
      expect(salto).toHaveFocus();

      await user.keyboard("{Enter}");
      expect(screen.getByRole("main")).toHaveFocus();
    });

    it("é operável por teclado até o botão Sair", async () => {
      const user = userEvent.setup();
      renderizar("/admin");

      await user.tab(); // salto
      await user.tab();
      expect(screen.getByRole("link", { name: "Início" })).toHaveFocus();
      await user.tab();
      expect(screen.getByRole("link", { name: "Notícias" })).toHaveFocus();
      await user.tab();
      expect(screen.getByRole("link", { name: "Contatos" })).toHaveFocus();
      await user.tab();
      expect(screen.getByRole("button", { name: "Sair" })).toHaveFocus();
    });

    it("insere noindex,nofollow enquanto montado e remove ao desmontar", () => {
      const { unmount } = renderizar("/admin");

      expect(document.head.querySelector('meta[name="robots"]')).toHaveAttribute("content", "noindex,nofollow");

      unmount();

      expect(document.head.querySelector('meta[name="robots"]')).toBeNull();
    });
  });

  describe("celular e tablet (< 1024 px)", () => {
    beforeEach(() => simularDesktop(false));

    it("mostra barra superior com o título da seção e menu fechado", () => {
      renderizar("/admin/contatos");

      expect(screen.getByRole("banner")).toHaveTextContent("Contatos");
      expect(screen.getByRole("button", { name: "Abrir menu" })).toHaveAttribute("aria-expanded", "false");
      expect(screen.queryByRole("navigation", { name: "Menu do painel" })).not.toBeInTheDocument();
    });

    it("abre a gaveta pelo botão, navega e fecha ao escolher um item", async () => {
      const user = userEvent.setup();
      renderizar("/admin");

      await user.click(screen.getByRole("button", { name: "Abrir menu" }));
      const nav = await screen.findByRole("navigation", { name: "Menu do painel" });
      await user.click(within(nav).getByRole("link", { name: "Notícias" }));

      expect(screen.getByRole("heading", { level: 1, name: "Notícias da página" })).toBeInTheDocument();
      await waitFor(() => expect(screen.queryByRole("navigation", { name: "Menu do painel" })).not.toBeInTheDocument());
    });

    it("fecha a gaveta com Escape", async () => {
      const user = userEvent.setup();
      renderizar("/admin");

      await user.click(screen.getByRole("button", { name: "Abrir menu" }));
      await screen.findByRole("navigation", { name: "Menu do painel" });
      await user.keyboard("{Escape}");

      await waitFor(() => expect(screen.queryByRole("navigation", { name: "Menu do painel" })).not.toBeInTheDocument());
    });

    it("Sair na gaveta encerra a sessão", async () => {
      const user = userEvent.setup();
      renderizar("/admin");

      await user.click(screen.getByRole("button", { name: "Abrir menu" }));
      await user.click(await screen.findByRole("button", { name: "Sair" }));

      expect(logoutMock).toHaveBeenCalledTimes(1);
      expect(await screen.findByRole("heading", { name: "Tela de login" })).toBeInTheDocument();
    });
  });
});
