import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { HomeNews, HomeNewsCard } from "./HomeNews";
import { ApiClientError } from "../../lib/api";
import { toNoticiaView } from "../../features/noticias/noticia-view";
import {
  comProviders,
  noticiaDto,
  paginaDto,
  SLUGS_EXEMPLO,
} from "../../features/noticias/noticias.fixtures";

const apiMock = vi.hoisted(() => ({ listarNoticias: vi.fn(), buscarNoticia: vi.fn() }));
vi.mock("../../features/noticias/api", () => apiMock);

beforeEach(() => {
  apiMock.listarNoticias.mockReset();
});

describe("HomeNewsCard", () => {
  it("preserva o idioma ao abrir uma notícia e usa o slug da API", () => {
    render(comProviders(<HomeNewsCard item={toNoticiaView(noticiaDto("noticia-missao-espanha"))} />, "/en"));

    expect(screen.getByRole("link", { name: /read more/i })).toHaveAttribute(
      "href",
      "/en/noticias/noticia-missao-espanha",
    );
  });

  it("em inglês exibe o selo em português e marca o texto da notícia como pt-BR", () => {
    const dto = noticiaDto("noticia-premio-fortec");
    render(comProviders(<HomeNewsCard item={toNoticiaView(dto)} />, "/en"));

    expect(screen.getByText("Content in Portuguese")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 3, name: dto.titulo })).toHaveAttribute("lang", "pt-BR");
    expect(screen.getByText(dto.resumo)).toHaveAttribute("lang", "pt-BR");
    expect(screen.getByText("August 12, 2026")).toBeInTheDocument();
  });

  it("em português não exibe o selo", () => {
    render(comProviders(<HomeNewsCard item={toNoticiaView(noticiaDto("noticia-premio-fortec"))} />, "/"));

    expect(screen.queryByText("Conteúdo em português")).toBeNull();
    expect(screen.getByText("12 de agosto de 2026")).toBeInTheDocument();
  });
});

describe("HomeNews", () => {
  it.each([1, 2, 3])("exibe cada notícia uma única vez com %i notícia(s)", async (quantidade) => {
    const noticias = SLUGS_EXEMPLO.slice(0, quantidade).map((slug) => noticiaDto(slug));
    apiMock.listarNoticias.mockResolvedValue(paginaDto(noticias));

    render(comProviders(<HomeNews />));

    expect(await screen.findAllByRole("article")).toHaveLength(quantidade);
    for (const noticia of noticias) {
      expect(screen.getAllByRole("heading", { level: 3, name: noticia.titulo })).toHaveLength(1);
    }
  });

  it("mostra estado de carregamento acessível com espaço reservado", () => {
    apiMock.listarNoticias.mockReturnValue(new Promise(() => undefined));

    render(comProviders(<HomeNews />));

    expect(screen.getByRole("status", { name: "Carregando notícias" })).toHaveAttribute("aria-busy", "true");
    expect(screen.getByRole("heading", { level: 2, name: /arqueatec em movimento/i })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Próximo artigo" })).toBeNull();
  });

  it("consome a API pública com size 3 e renderiza os cartões", async () => {
    apiMock.listarNoticias.mockResolvedValue(paginaDto(SLUGS_EXEMPLO.map((slug) => noticiaDto(slug))));

    render(comProviders(<HomeNews />));

    expect(await screen.findAllByRole("heading", { level: 3, name: "Título de noticia-premio-fortec" })).not.toHaveLength(0);
    expect(apiMock.listarNoticias).toHaveBeenCalledWith({ size: 3 }, expect.anything());
    const hrefs = screen
      .getAllByRole("link", { name: /ler mais sobre/i })
      .map((link) => link.getAttribute("href"));
    expect(new Set(hrefs)).toEqual(new Set(SLUGS_EXEMPLO.map((slug) => `/noticias/${slug}`)));
    expect(screen.getByRole("button", { name: "Próximo artigo" })).toBeInTheDocument();
  });

  it("exibe o selo em português nos cartões quando o idioma não é pt-BR", async () => {
    apiMock.listarNoticias.mockResolvedValue(paginaDto([noticiaDto("noticia-premio-fortec")]));

    render(comProviders(<HomeNews />, "/es"));

    expect((await screen.findAllByText("Contenido en portugués")).length).toBeGreaterThan(0);
    expect(screen.getAllByRole("link", { name: /leer más|ler mais/i })[0]).toHaveAttribute(
      "href",
      "/es/noticias/noticia-premio-fortec",
    );
  });

  it("exibe estado vazio acessível quando não há notícias publicadas", async () => {
    apiMock.listarNoticias.mockResolvedValue(paginaDto([]));

    render(comProviders(<HomeNews />));

    expect(await screen.findByText("Ainda não há notícias publicadas.")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Ainda não há notícias publicadas.");
    expect(screen.queryByRole("button", { name: "Próximo artigo" })).toBeNull();
  });

  it("exibe erro acessível sem quebrar a página e recarrega ao tentar de novo", async () => {
    const usuario = userEvent.setup();
    apiMock.listarNoticias.mockRejectedValueOnce(new ApiClientError(503, "HTTP_503", "indisponível"));
    apiMock.listarNoticias.mockResolvedValue(paginaDto([noticiaDto("noticia-premio-fortec")]));

    render(comProviders(<HomeNews />));

    const tentar = await screen.findByRole("button", { name: "Tentar novamente" });
    expect(screen.getByRole("status")).toHaveTextContent("Não foi possível carregar as notícias agora");
    expect(screen.getByRole("heading", { level: 2, name: /arqueatec em movimento/i })).toBeInTheDocument();

    await usuario.click(tentar);

    const cartoes = await screen.findAllByRole("article");
    expect(within(cartoes[0] as HTMLElement).getByRole("heading", { level: 3 })).toBeInTheDocument();
  });
});
