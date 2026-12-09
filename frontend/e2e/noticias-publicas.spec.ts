import { test, expect } from "@playwright/test";
import { mockAdminApi, noticiaSeedDocumento, noticiaSeedTexto, SLUG_DOCUMENTO, URL_EXTERNA, type ApiFake } from "./fixtures/admin";

const TITULO = "Novas regras para o fogo no Cerrado";

test.describe("Notícias públicas com conteúdo rico (Spec 026)", () => {
  let api: ApiFake;

  test.beforeEach(async ({ page }) => {
    api = await mockAdminApi(page, { noticias: [noticiaSeedDocumento(), noticiaSeedTexto()] });
  });

  test("AC-026-006: a home lista as notícias vindas da API e leva ao detalhe", async ({ page }) => {
    await page.goto("/");

    const secao = page.locator("section#noticias");
    await expect(secao).toBeVisible();
    await expect(secao.getByText(TITULO).first()).toBeVisible();
    expect(api.requisicoesDe("GET", "/public/noticias").length).toBeGreaterThan(0);

    // O carrossel mantém cartões fora da área visível: o link deve apontar ao slug e o visível é clicado.
    const links = secao.getByRole("link", { name: `Ler mais sobre: ${TITULO}` });
    await expect(links.first()).toHaveAttribute("href", `/noticias/${SLUG_DOCUMENTO}`);
    const visivel = await links.evaluateAll((els) => {
      const i = els.findIndex((el) => {
        const r = el.getBoundingClientRect();
        return r.left >= 0 && r.right <= window.innerWidth && r.width > 0;
      });
      return i;
    });
    expect(visivel).toBeGreaterThanOrEqual(0);
    await links.nth(visivel).scrollIntoViewIfNeeded();
    await links.nth(visivel).click();
    await expect(page).toHaveURL(new RegExp(`/noticias/${SLUG_DOCUMENTO}$`));
    await expect(page.getByRole("heading", { level: 1, name: TITULO })).toBeVisible();
  });

  test("AC-026-006/008: o detalhe DOCUMENTO_V1 renderiza h2, lista, citação, figura e link externo seguro", async ({ page }) => {
    // Mede o deslocamento acumulado de layout (CLS ≤ 0,1) desde o início do carregamento.
    await page.addInitScript(() => {
      (window as unknown as { __cls: number }).__cls = 0;
      new PerformanceObserver((lista) => {
        for (const e of lista.getEntries() as unknown as Array<{ value: number; hadRecentInput: boolean }>) {
          if (!e.hadRecentInput) (window as unknown as { __cls: number }).__cls += e.value;
        }
      }).observe({ type: "layout-shift", buffered: true });
    });

    await page.goto(`/noticias/${SLUG_DOCUMENTO}`);

    await expect(page.getByRole("heading", { level: 1, name: TITULO })).toBeVisible();
    await expect(page.locator("h1")).toHaveCount(1);

    const artigo = page.locator("article");
    await expect(artigo).toHaveAttribute("lang", "pt-BR");
    await expect(artigo.getByRole("heading", { level: 2, name: "Subtítulo da matéria" })).toBeVisible();

    const itens = artigo.locator("ul > li");
    await expect(itens).toHaveCount(2);
    await expect(itens.nth(0)).toContainText("Item alfa da lista");
    await expect(artigo.locator("blockquote")).toContainText("Uma citação relevante do especialista.");

    const figura = artigo.locator("figure");
    await expect(figura).toHaveCount(1);
    await expect(figura.locator("img")).toHaveAttribute("alt", "Mapa de focos de calor no Cerrado");
    await expect(figura.locator("figcaption")).toHaveText("Focos detectados em setembro");
    // A imagem do corpo foi realmente carregada pela rota pública de imagens.
    await expect.poll(() => figura.locator("img").evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0)).toBe(true);

    const link = artigo.getByRole("link", { name: /painel do INPE/ });
    await expect(link).toHaveAttribute("href", URL_EXTERNA);
    await expect(link).toHaveAttribute("target", "_blank");
    expect(await link.getAttribute("rel")).toContain("noopener");

    // Esperar pelas imagens e fontes antes de ler o CLS final.
    await page.waitForLoadState("networkidle");
    await page.evaluate(() => document.fonts.ready);
    const cls = await page.evaluate(() => (window as unknown as { __cls: number }).__cls);
    expect(cls).toBeLessThanOrEqual(0.1);
  });

  test("AC-026-008: notícia legada em TEXTO continua legível", async ({ page }) => {
    await page.goto("/noticias/noticia-em-texto-simples");
    await expect(page.getByRole("heading", { level: 1, name: "Notícia legada em texto simples" })).toBeVisible();
    await expect(page.locator("article")).toContainText("Corpo em texto simples da notícia legada.");
  });

  test("AC-026-011: /en mantém o conteúdo em português, com selo e lang=pt-BR no artigo", async ({ page }) => {
    await page.goto(`/en/noticias/${SLUG_DOCUMENTO}`);

    await expect(page.getByRole("heading", { level: 1, name: TITULO })).toBeVisible();
    await expect(page.getByText(/Content in Portuguese|Conteúdo em português/)).toBeVisible();
    await expect(page.locator("article")).toHaveAttribute("lang", "pt-BR");
    await expect(page.locator("h1")).toHaveAttribute("lang", "pt-BR");
    await expect(page.locator("html")).toHaveAttribute("lang", /^en/);

    // Em português o selo não aparece.
    await page.goto(`/noticias/${SLUG_DOCUMENTO}`);
    await expect(page.getByRole("heading", { level: 1, name: TITULO })).toBeVisible();
    await expect(page.getByText(/Content in Portuguese|Conteúdo em português/)).toHaveCount(0);
  });

  test("AC-026-011: erro 500 da API mostra estado acessível com nova tentativa; 404 mostra a página de não encontrada", async ({ page }) => {
    api.statusPublico = 500;
    await page.goto(`/noticias/${SLUG_DOCUMENTO}`);

    const erro = page.getByRole("status").filter({ hasText: "Não foi possível carregar as notícias agora" });
    await expect(erro).toBeVisible({ timeout: 15_000 });
    const tentar = erro.getByRole("button", { name: "Tentar novamente" });
    await expect(tentar).toBeVisible();
    // Alvo de toque confortável (≥ 44 px).
    expect((await tentar.boundingBox())!.height).toBeGreaterThanOrEqual(44);

    api.statusPublico = null;
    await tentar.click();
    await expect(page.getByRole("heading", { level: 1, name: TITULO })).toBeVisible();

    await page.goto("/noticias/slug-inexistente");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/não encontrada|Notícia não encontrada|não encontrad/i);
  });

  test("AC-026-006: erro 500 na home mostra o estado de erro da seção sem quebrar a página", async ({ page }) => {
    api.statusPublico = 500;
    await page.goto("/");
    const secao = page.locator("section#noticias");
    await expect(secao.getByRole("status").filter({ hasText: "Não foi possível carregar as notícias agora" })).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.locator("main").first()).toBeVisible();
  });
});
