import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { resolverUrlImagem } from "../../../noticias/noticia-view";
import { estadoInicial, type CamposEditor } from "./editorReducer";
import { PreviaCard } from "./PreviaCard";

function camposCom(parcial: Partial<CamposEditor> = {}): CamposEditor {
  return { ...estadoInicial().campos, ...parcial };
}

function montar(campos: CamposEditor) {
  return render(
    <MemoryRouter>
      <PreviaCard campos={campos} />
    </MemoryRouter>,
  );
}

describe("PreviaCard", () => {
  it("mostra título, resumo, tag, data e capa como o card da home", () => {
    montar(
      camposCom({
        titulo: "Brigada reforça o monitoramento",
        resumo: "Equipes ampliam rondas no período seco.",
        tag: "Prevenção",
        dataPublicacao: "2026-03-10T15:00:00Z",
        capa: { imagemPublicId: "i1", url: "/api/v1/public/imagens/i1", alt: "Brigadistas em campo" },
      }),
    );

    expect(screen.getByRole("article", { name: "Abrir notícia: Brigada reforça o monitoramento" })).toBeInTheDocument();
    expect(screen.getByText("Equipes ampliam rondas no período seco.")).toBeInTheDocument();
    expect(screen.getByText("Prevenção")).toBeInTheDocument();
    expect(screen.getByText("10 de março de 2026")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Brigadistas em campo" })).toHaveAttribute("src", resolverUrlImagem("/api/v1/public/imagens/i1"));
  });

  it("sem capa, mostra o espaço 'Sem imagem' do card", () => {
    montar(camposCom({ titulo: "Sem foto" }));

    expect(screen.getByText("Sem imagem")).toBeInTheDocument();
  });

  it("com título e resumo vazios, usa textos de apoio em vez de um card em branco", () => {
    montar(camposCom());

    expect(screen.getByText("Título da notícia")).toBeInTheDocument();
    expect(screen.getByText("O resumo aparece aqui.")).toBeInTheDocument();
  });

  it("sem data de publicação, mostra a data de hoje (a publicação define o dia)", () => {
    montar(camposCom({ titulo: "X" }));

    const ano = String(new Date().getUTCFullYear());
    expect(screen.getByText(new RegExp(`\\d{1,2} de [a-zç]+ de ${ano}`))).toBeInTheDocument();
  });

  it("descrição vazia da capa cai no título, como no site", () => {
    montar(camposCom({ titulo: "Título X", capa: { imagemPublicId: "i1", url: "/api/v1/public/imagens/i1", alt: "  " } }));

    expect(screen.getByRole("img", { name: "Título X" })).toBeInTheDocument();
  });

  it("o card da prévia não é um link (não navega para fora do editor)", () => {
    montar(camposCom({ titulo: "Sem navegação" }));

    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("explica o que a prévia representa", () => {
    montar(camposCom());

    expect(screen.getByText(/página inicial e na lista de notícias/)).toBeInTheDocument();
  });
});
