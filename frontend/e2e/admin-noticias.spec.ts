import { test, expect, type Page } from "@playwright/test";
import { arquivoPng, login, mockAdminApi, noticiaSeedDocumento, type ApiFake } from "./fixtures/admin";

const TITULO = "Satélites revelam queda nos focos de calor";
const RESUMO = "Monitoramento aponta redução consistente nas áreas de fazenda parceiras.";
const SLUG_ESPERADO = "satelites-revelam-queda-nos-focos-de-calor";

const corpo = (page: Page) => page.getByRole("textbox", { name: "Corpo da notícia" });
const quadro = (page: Page) => page.getByTestId("quadro-previa");
const barra = (page: Page) => page.getByRole("toolbar", { name: "Formatação do texto" });

async function aguardarEditor(page: Page) {
  await expect(corpo(page)).toBeVisible();
  // A barra só funciona quando a instância do Tiptap foi entregue ao editor.
  await expect(barra(page).getByRole("button", { name: "Negrito" })).not.toHaveAttribute("aria-disabled", "true");
}

test.describe("Fluxo editorial no editor visual de notícias (Spec 027)", () => {
  let api: ApiFake;

  test.beforeEach(async ({ page }) => {
    api = await mockAdminApi(page, { noticias: [noticiaSeedDocumento()] });
  });

  test("AC-027-002/003/005/007/010/018: criar com 2 imagens, salvar rascunho, publicar e ver no site público", async ({ page }) => {
    await login(page, "/admin/noticias/nova");
    await aguardarEditor(page);

    // Nada de rede para /admin/noticias enquanto se edita (AC-027-014) e nenhuma pendência escondida.
    await expect(page.getByRole("button", { name: "Publicar", exact: true })).toBeDisabled();

    // Título e resumo escritos no próprio lugar em que aparecem (AC-027-002).
    await page.locator("#noticia-titulo").fill(TITULO);
    await page.locator("#noticia-resumo").fill(RESUMO);
    await expect(page.getByRole("heading", { level: 1, name: TITULO }).first()).toBeVisible();

    // Corpo: parágrafo, subtítulo (H2) pela barra e trecho em negrito (AC-027-005).
    await corpo(page).click();
    await page.keyboard.type("Primeiro parágrafo da matéria sobre queimadas.");
    await page.keyboard.press("Enter");
    // O Tiptap devolve o foco ao texto de forma assíncrona; teclar antes iria para a barra.
    await barra(page).getByRole("button", { name: "Subtítulo" }).click();
    await expect(corpo(page)).toBeFocused();
    await expect(barra(page).getByRole("button", { name: "Subtítulo" })).toHaveAttribute("aria-pressed", "true");
    await page.keyboard.type("Subtítulo da seção");
    await page.keyboard.press("Enter");
    await barra(page).getByRole("button", { name: "Negrito" }).click();
    await expect(corpo(page)).toBeFocused();
    await expect(barra(page).getByRole("button", { name: "Negrito" })).toHaveAttribute("aria-pressed", "true");
    await page.keyboard.type("Texto com destaque");

    await expect(corpo(page).locator("h2")).toHaveText("Subtítulo da seção");
    await expect(corpo(page).locator("strong")).toHaveText("Texto com destaque");

    // Duas imagens no corpo, pela barra (AC-027-007).
    const entradaCorpo = page.getByTestId("entrada-imagem-corpo");
    await entradaCorpo.setInputFiles(arquivoPng("foto-1.png"));
    await expect(page.locator("figure[data-figura]")).toHaveCount(1);
    await corpo(page).click();
    await page.keyboard.press("Control+End");
    await entradaCorpo.setInputFiles(arquivoPng("foto-2.png"));
    await expect(page.locator("figure[data-figura]")).toHaveCount(2);
    expect(api.contagem("POST", "/admin/imagens")).toBe(2);

    // Sem texto alternativo a publicação é bloqueada (pendências).
    const alts = page.getByLabel("Descrição da imagem (texto alternativo)");
    await expect(alts).toHaveCount(2);
    await alts.nth(0).fill("Gráfico de focos de calor por mês");
    await alts.nth(1).fill("Fazenda monitorada por satélite");
    await page.getByLabel("Legenda (opcional)").first().fill("Fonte: monitoramento Arqueatec");

    // Capa com texto alternativo.
    await page.getByTestId("entrada-capa").setInputFiles(arquivoPng("capa.png"));
    const altCapa = page.getByLabel("Descrição da imagem de capa");
    await expect(altCapa).toBeVisible();
    await altCapa.fill("Vista aérea da lavoura");

    // Metadados: a tag é obrigatória; o endereço é sugerido a partir do título (AC-027-003).
    await expect(page.locator("#noticia-slug")).toHaveValue(SLUG_ESPERADO);
    await expect(page.getByRole("button", { name: "Publicar", exact: true })).toBeDisabled();
    await expect(page.getByRole("heading", { name: /^Pendências \([1-9]/ })).toBeVisible();
    await page.locator("#noticia-tag").fill("Monitoramento");
    await expect(page.getByRole("heading", { name: "Pendências (0)" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Publicar", exact: true })).toBeEnabled();

    // Nenhuma gravação até aqui (digitar não chama o servidor).
    expect(api.contagem("POST", "/admin/noticias")).toBe(0);
    expect(api.contagem("PUT", "/admin/noticias")).toBe(0);

    // Salvar rascunho.
    await page.getByRole("button", { name: "Salvar rascunho" }).click();
    await expect(page).toHaveURL(/\/admin\/noticias\/[0-9a-f-]{36}$/);
    const criacao = api.requisicoesDe("POST", "/admin/noticias").filter((r) => r.path === "/admin/noticias");
    expect(criacao).toHaveLength(1);
    const enviado = JSON.parse(criacao[0].body as string);
    expect(enviado).toMatchObject({ titulo: TITULO, resumo: RESUMO, tag: "Monitoramento", slug: SLUG_ESPERADO, estado: "RASCUNHO", formatoConteudo: "DOCUMENTO_V1" });
    const doc = JSON.parse(enviado.conteudo);
    expect(doc.content.filter((n: { type: string }) => n.type === "figura")).toHaveLength(2);
    expect(doc.content.some((n: { type: string; attrs?: { level: number } }) => n.type === "heading" && n.attrs?.level === 2)).toBe(true);
    expect(JSON.stringify(doc)).toContain('"bold"');
    expect(enviado.imagemPublicId).toBeTruthy();
    expect(enviado.imagemAlt).toBe("Vista aérea da lavoura");

    const salva = [...api.noticias.values()].find((n) => n.slug === SLUG_ESPERADO)!;
    expect(salva.estado).toBe("RASCUNHO");
    // Rascunho não aparece no site público.
    await page.goto(`/noticias/${SLUG_ESPERADO}`);
    await expect(page.getByRole("heading", { level: 1, name: /não encontrada/i })).toBeVisible();

    // Publicar com confirmação (AC-027-010).
    await page.goto(`/admin/noticias/${salva.publicId}`);
    await aguardarEditor(page);
    await page.getByRole("button", { name: "Publicar", exact: true }).click();
    const confirmacao = page.getByRole("dialog", { name: "Publicar notícia?" });
    await expect(confirmacao).toContainText("vai ao ar imediatamente");
    await confirmacao.getByRole("button", { name: "Publicar", exact: true }).click();
    await expect(page.getByText("Notícia publicada")).toBeVisible();
    expect(api.noticias.get(salva.publicId)!.estado).toBe("PUBLICADO");
    expect(api.noticias.get(salva.publicId)!.dataPublicacao).not.toBeNull();

    // Visível no site público, com a estrutura correta.
    await page.goto(`/noticias/${SLUG_ESPERADO}`);
    await expect(page.getByRole("heading", { level: 1, name: TITULO })).toBeVisible();
    const artigo = page.locator("article");
    await expect(artigo.getByRole("heading", { level: 2, name: "Subtítulo da seção" })).toBeVisible();
    await expect(artigo.locator("strong")).toHaveText("Texto com destaque");
    await expect(artigo.locator("figure")).toHaveCount(2);
    await expect(artigo.locator("figure img").nth(0)).toHaveAttribute("alt", "Gráfico de focos de calor por mês");
    await expect(artigo.locator("figure img").nth(1)).toHaveAttribute("alt", "Fazenda monitorada por satélite");
    await expect(artigo.locator("figcaption")).toHaveText("Fonte: monitoramento Arqueatec");
    await expect(page.locator("header img[alt='Vista aérea da lavoura']")).toBeVisible();
  });

  test("AC-027-010/018: editar notícia publicada pede confirmação de que vai ao ar imediatamente", async ({ page }) => {
    const seed = noticiaSeedDocumento();
    await login(page, `/admin/noticias/${seed.publicId}`);
    await aguardarEditor(page);
    await expect(page.locator("#noticia-titulo")).toHaveValue(seed.titulo);
    await expect(page.getByText("Tudo salvo")).toBeVisible();

    // Estado publicado: o botão principal é "Salvar alterações" e não há "Publicar".
    await expect(page.getByRole("button", { name: "Publicar", exact: true })).toHaveCount(0);

    await page.locator("#noticia-titulo").fill("Título revisado depois de publicado");
    await expect(page.getByText("Alterações não salvas")).toBeVisible();
    await page.getByRole("button", { name: "Salvar alterações" }).click();

    const confirmacao = page.getByRole("dialog", { name: "Salvar alterações?" });
    await expect(confirmacao).toContainText("vão ao ar imediatamente");

    // Cancelar não grava nada.
    await confirmacao.getByRole("button", { name: "Cancelar" }).click();
    await expect(confirmacao).toBeHidden();
    expect(api.contagem("PUT", "/admin/noticias")).toBe(0);

    await page.getByRole("button", { name: "Salvar alterações" }).click();
    await page.getByRole("dialog", { name: "Salvar alterações?" }).getByRole("button", { name: "Salvar alterações" }).click();
    await expect(page.getByText("Alterações salvas")).toBeVisible();

    const put = api.requisicoesDe("PUT", "/admin/noticias/");
    expect(put).toHaveLength(1);
    expect(JSON.parse(put[0].body as string)).toMatchObject({ titulo: "Título revisado depois de publicado", estado: "PUBLICADO", versao: seed.versao });
    expect(api.noticias.get(seed.publicId)!.versao).toBe(seed.versao + 1);

    // Reflete imediatamente no site público.
    await page.goto(`/noticias/${seed.slug}`);
    await expect(page.getByRole("heading", { level: 1, name: "Título revisado depois de publicado" })).toBeVisible();
  });

  test("AC-027-015/016: pré-visualização em celular, tema escuro (só no quadro) e card", async ({ page }) => {
    const seed = noticiaSeedDocumento();
    await login(page, `/admin/noticias/${seed.publicId}`);
    await aguardarEditor(page);

    const frame = quadro(page);
    await expect(frame).toHaveAttribute("data-largura", "desktop");
    const larguraDesktop = (await frame.boundingBox())!.width;
    expect(larguraDesktop).toBeGreaterThan(600);

    // Celular: quadro de ~390 px.
    await page.getByRole("button", { name: "Celular" }).click();
    await expect(frame).toHaveAttribute("data-largura", "celular");
    await expect.poll(async () => Math.round((await frame.boundingBox())!.width)).toBeGreaterThanOrEqual(380);
    const larguraCelular = (await frame.boundingBox())!.width;
    expect(larguraCelular).toBeLessThanOrEqual(392);
    // Dentro do quadro vale o layout móvel (uma coluna): o título não é mais largo que o quadro.
    expect((await frame.locator("h1").boundingBox())!.width).toBeLessThanOrEqual(larguraCelular);

    // Escuro: apenas o quadro recebe data-theme="dark"; o painel não muda.
    const fundoPainelAntes = await page.locator("#admin-main").evaluate((el) => getComputedStyle(el).backgroundColor);
    await page.getByRole("button", { name: "Escuro" }).click();
    await expect(frame).toHaveAttribute("data-theme", "dark");
    await expect(page.locator('[data-theme="dark"]')).toHaveCount(1);
    const fundoQuadro = await frame.evaluate((el) => getComputedStyle(el).backgroundColor);
    const fundoPainelDepois = await page.locator("#admin-main").evaluate((el) => getComputedStyle(el).backgroundColor);
    expect(fundoPainelDepois).toBe(fundoPainelAntes);
    expect(fundoQuadro).not.toBe(fundoPainelDepois);
    await page.getByRole("button", { name: "Claro" }).click();
    await expect(frame).toHaveAttribute("data-theme", "light");

    // Card: mostra o card com os dados em edição e esconde a barra de formatação.
    await page.locator("#noticia-titulo").fill("Título que aparece no card");
    await page.getByRole("button", { name: "Card" }).click();
    await expect(barra(page)).toHaveCount(0);
    await expect(frame.getByText("Título que aparece no card")).toBeVisible();
    await expect(frame.getByText(seed.tag, { exact: false }).first()).toBeVisible();
    await page.getByRole("button", { name: "Artigo" }).click();
    await expect(barra(page)).toBeVisible();
    await expect(page.locator("#noticia-titulo")).toHaveValue("Título que aparece no card");
  });
});
