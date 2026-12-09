import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { BarraPreVisualizacao, type BarraPreVisualizacaoProps } from "./BarraPreVisualizacao";

function montar(props: Partial<BarraPreVisualizacaoProps> = {}) {
  const chamadas = { onLargura: vi.fn(), onTema: vi.fn(), onModo: vi.fn() };
  render(
    <MemoryRouter initialEntries={["/admin/noticias/abc"]}>
      <Routes>
        <Route path="/admin/noticias" element={<p>Lista de notícias</p>} />
        <Route
          path="/admin/noticias/:id"
          element={<BarraPreVisualizacao largura="desktop" tema="claro" modo="artigo" {...chamadas} {...props} />}
        />
      </Routes>
    </MemoryRouter>,
  );
  return chamadas;
}

describe("BarraPreVisualizacao", () => {
  it("tem rótulos de texto em cada grupo, sem botões só com ícone", () => {
    montar();

    const largura = screen.getByRole("group", { name: "Largura" });
    expect(within(largura).getAllByRole("button").map((b) => b.textContent)).toEqual(["Celular", "Desktop"]);
    const tema = screen.getByRole("group", { name: "Tema" });
    expect(within(tema).getAllByRole("button").map((b) => b.textContent)).toEqual(["Claro", "Escuro"]);
    const modo = screen.getByRole("group", { name: "Mostrar" });
    expect(within(modo).getAllByRole("button").map((b) => b.textContent)).toEqual(["Artigo", "Card"]);
  });

  it("marca a opção atual com aria-pressed", () => {
    montar({ largura: "celular", tema: "escuro", modo: "card" });

    expect(screen.getByRole("button", { name: "Celular" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Desktop" })).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByRole("button", { name: "Escuro" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Card" })).toHaveAttribute("aria-pressed", "true");
  });

  it("chama os callbacks com o valor escolhido", async () => {
    const user = userEvent.setup();
    const { onLargura, onTema, onModo } = montar();

    await user.click(screen.getByRole("button", { name: "Celular" }));
    await user.click(screen.getByRole("button", { name: "Escuro" }));
    await user.click(screen.getByRole("button", { name: "Card" }));

    expect(onLargura).toHaveBeenCalledWith("celular");
    expect(onTema).toHaveBeenCalledWith("escuro");
    expect(onModo).toHaveBeenCalledWith("card");
  });

  it("clicar na opção já ativa não limpa a escolha", async () => {
    const user = userEvent.setup();
    const { onLargura } = montar();

    await user.click(screen.getByRole("button", { name: "Desktop" }));

    expect(onLargura).not.toHaveBeenCalled();
  });

  it("o botão de alvo mínimo de 44 px está declarado nas opções", () => {
    montar();

    expect(screen.getByRole("button", { name: "Celular" })).toHaveStyle({ minHeight: "44px" });
  });

  it("o link 'Notícias' volta para a lista", async () => {
    const user = userEvent.setup();
    montar();

    const voltar = screen.getByRole("link", { name: "Voltar para Notícias" });
    expect(voltar).toHaveTextContent("Notícias");
    await user.click(voltar);

    expect(screen.getByText("Lista de notícias")).toBeInTheDocument();
  });

  it("o link de voltar é o primeiro item na ordem de tabulação", async () => {
    const user = userEvent.setup();
    montar();

    await user.tab();

    expect(screen.getByRole("link", { name: "Voltar para Notícias" })).toHaveFocus();
  });
});
