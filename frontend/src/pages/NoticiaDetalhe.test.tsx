import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { describe, expect, it } from "vitest";
import NoticiaDetalhe from "./NoticiaDetalhe";
import { NOTICIAS_MOCK } from "../features/noticias/noticia-content";

const renderRota = (noticiaId: string) =>
  render(
    <MemoryRouter initialEntries={[`/noticias/${noticiaId}`]}>
      <Routes>
        <Route path="/noticias/:noticiaId" element={<NoticiaDetalhe />} />
      </Routes>
    </MemoryRouter>,
  );

describe("NoticiaDetalhe", () => {
  it.each(NOTICIAS_MOCK)("renderiza o mock $id na URL própria", (noticia) => {
    renderRota(noticia.id);

    expect(screen.getByRole("heading", { level: 1, name: noticia.title })).toBeInTheDocument();
    expect(screen.getByText(noticia.excerpt)).toBeInTheDocument();
    expect(screen.getByRole("img", { name: noticia.alt })).toBeInTheDocument();
    expect(screen.getByRole("article", { name: `Conteúdo da notícia: ${noticia.title}` })).toBeInTheDocument();
  });

  it("oferece navegação para as outras três notícias", () => {
    renderRota(NOTICIAS_MOCK[0].id);

    expect(screen.getByRole("heading", { level: 2, name: "Outras notícias" })).toBeInTheDocument();
    expect(screen.getAllByText("Ler notícia →")).toHaveLength(3);
  });

  it("exibe 404 quando o identificador não existe", () => {
    renderRota("noticia-inexistente");

    expect(screen.getByRole("heading", { level: 1, name: "Página não encontrada" })).toBeInTheDocument();
  });
});
