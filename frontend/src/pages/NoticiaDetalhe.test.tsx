import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import NoticiaDetalhe from "./NoticiaDetalhe";
import { ApiClientError } from "../lib/api";
import {
  comProviders,
  noticiaDto,
  paginaDto,
  SLUGS_EXEMPLO,
} from "../features/noticias/noticias.fixtures";

const apiMock = vi.hoisted(() => ({ listarNoticias: vi.fn(), buscarNoticia: vi.fn() }));
vi.mock("../features/noticias/api", () => apiMock);

const renderRota = (rota: string) =>
  render(
    comProviders(
      <Routes>
        <Route path="/noticias/:slug" element={<NoticiaDetalhe />} />
        <Route path="/en/noticias/:slug" element={<NoticiaDetalhe />} />
        <Route path="/es/noticias/:slug" element={<NoticiaDetalhe />} />
      </Routes>,
      rota,
    ),
  );

const [slugAtual] = SLUGS_EXEMPLO;
const todas = [...SLUGS_EXEMPLO, "noticia-certificacao-nbr17044"];

beforeEach(() => {
  apiMock.listarNoticias.mockReset();
  apiMock.buscarNoticia.mockReset();
  apiMock.listarNoticias.mockResolvedValue(paginaDto(todas.map((slug) => noticiaDto(slug))));
});

describe("NoticiaDetalhe", () => {
  it("renderiza a notícia vinda da API na URL do slug", async () => {
    const dto = noticiaDto(slugAtual);
    apiMock.buscarNoticia.mockResolvedValue(dto);

    renderRota(`/noticias/${slugAtual}`);

    expect(await screen.findByRole("heading", { level: 1, name: dto.titulo })).toBeInTheDocument();
    expect(screen.getByText(dto.resumo)).toBeInTheDocument();
    expect(screen.getByRole("img", { name: dto.imagemAlt ?? "" })).toHaveAttribute(
      "src",
      expect.stringMatching(/\/api\/v1\/public\/imagens\/capa$/),
    );
    const artigo = screen.getByRole("article", { name: `Sobre esta publicação: ${dto.titulo}` });
    expect(within(artigo).getAllByText(/parágrafo da notícia/)).toHaveLength(3);
    expect(apiMock.buscarNoticia).toHaveBeenCalledWith(slugAtual, expect.anything());
  });

  it("mostra estado de carregamento acessível antes da resposta", () => {
    apiMock.buscarNoticia.mockReturnValue(new Promise(() => undefined));

    renderRota(`/noticias/${slugAtual}`);

    expect(screen.getByRole("status", { name: "Carregando notícias" })).toHaveAttribute("aria-busy", "true");
  });

  it("oferece navegação para as outras três notícias, sem repetir a atual", async () => {
    apiMock.buscarNoticia.mockResolvedValue(noticiaDto(slugAtual));

    renderRota(`/noticias/${slugAtual}`);

    expect(await screen.findByRole("heading", { level: 2, name: "Outras notícias" })).toBeInTheDocument();
    const secao = await screen.findByRole("region", { name: "Outras notícias" });
    await waitFor(() => expect(within(secao).getAllByRole("link", { name: /Título de/ })).toHaveLength(3));
    expect(within(secao).getAllByText("Ler notícia →")).toHaveLength(3);
    expect(within(secao).queryByRole("link", { name: new RegExp(`Título de ${slugAtual}`) })).toBeNull();
    expect(apiMock.listarNoticias).toHaveBeenCalledWith({ page: 0, size: 4 }, expect.anything());
  });

  it("exibe 404 quando a API não encontra a notícia", async () => {
    apiMock.buscarNoticia.mockRejectedValue(new ApiClientError(404, "NOT_FOUND", "Notícia não encontrada"));

    renderRota("/noticias/noticia-inexistente");

    expect(await screen.findByRole("heading", { level: 1, name: "Página não encontrada" })).toBeInTheDocument();
  });

  it("exibe erro acessível quando a API falha e permite tentar de novo", async () => {
    const usuario = userEvent.setup();
    apiMock.buscarNoticia.mockRejectedValueOnce(new ApiClientError(503, "HTTP_503", "indisponível"));
    apiMock.buscarNoticia.mockResolvedValue(noticiaDto(slugAtual));

    renderRota(`/noticias/${slugAtual}`);

    const tentarNovamente = await screen.findByRole("button", { name: "Tentar novamente" });
    expect(screen.getByRole("status")).toHaveTextContent("Não foi possível carregar as notícias agora");

    await usuario.click(tentarNovamente);

    expect(await screen.findByRole("heading", { level: 1, name: `Título de ${slugAtual}` })).toBeInTheDocument();
  });

  it("renderiza o formato DOCUMENTO_V1 com semântica e imagens do corpo", async () => {
    const imagemId = "5f0c6f2e-6a6c-4b1c-9a55-0d6a7a7a1e11";
    apiMock.buscarNoticia.mockResolvedValue(
      noticiaDto(slugAtual, {
        formatoConteudo: "DOCUMENTO_V1",
        conteudo: JSON.stringify({
          type: "doc",
          content: [
            { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Contexto" }] },
            { type: "paragraph", content: [{ type: "text", text: "Texto rico." }] },
            { type: "figura", attrs: { imagemPublicId: imagemId, alt: "Equipe em campo", legenda: "Foto da equipe" } },
          ],
        }),
        imagensConteudo: [{ publicId: imagemId, url: `/api/v1/public/imagens/${imagemId}`, largura: 1600, altura: 900 }],
      }),
    );

    renderRota(`/noticias/${slugAtual}`);

    const artigo = await screen.findByRole("article");
    expect(within(artigo).getByRole("heading", { level: 2, name: "Contexto" })).toBeInTheDocument();
    const imagem = within(artigo).getByRole("img", { name: "Equipe em campo" });
    expect(imagem).toHaveAttribute("loading", "lazy");
    expect(imagem).toHaveAttribute("width", "1600");
    expect(imagem).toHaveAttribute("height", "900");
    expect(within(artigo).getByText("Foto da equipe").tagName).toBe("FIGCAPTION");
  });

  describe("idioma do conteúdo (AC-026-012)", () => {
    it("em português não mostra o selo", async () => {
      apiMock.buscarNoticia.mockResolvedValue(noticiaDto(slugAtual));

      renderRota(`/noticias/${slugAtual}`);

      await screen.findByRole("heading", { level: 1 });
      expect(screen.queryByText("Conteúdo em português")).toBeNull();
    });

    it("em inglês exibe o selo traduzido e marca o artigo como pt-BR", async () => {
      const dto = noticiaDto(slugAtual);
      apiMock.buscarNoticia.mockResolvedValue(dto);

      renderRota(`/en/noticias/${slugAtual}`);

      const titulo = await screen.findByRole("heading", { level: 1, name: dto.titulo });
      expect(screen.getByText("Content in Portuguese")).toBeInTheDocument();
      expect(titulo).toHaveAttribute("lang", "pt-BR");
      expect(screen.getByRole("article")).toHaveAttribute("lang", "pt-BR");
      expect(screen.getByRole("heading", { level: 2, name: "More news" })).toBeInTheDocument();
      await waitFor(() => expect(screen.getAllByText("Read article →").length).toBeGreaterThan(0));
    });

    it("em espanhol exibe o selo traduzido e marca o artigo como pt-BR", async () => {
      apiMock.buscarNoticia.mockResolvedValue(noticiaDto(slugAtual));

      renderRota(`/es/noticias/${slugAtual}`);

      await screen.findByRole("heading", { level: 1 });
      expect(screen.getByText("Contenido en portugués")).toBeInTheDocument();
      expect(screen.getByRole("article")).toHaveAttribute("lang", "pt-BR");
    });
  });
});
