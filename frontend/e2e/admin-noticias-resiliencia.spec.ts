import { test, expect, type Page } from "@playwright/test";
import { login, mockAdminApi, noticiaSeedDocumento, noticiaSeedRascunho, SLUG_DOCUMENTO, type ApiFake } from "./fixtures/admin";

const corpo = (page: Page) => page.getByRole("textbox", { name: "Corpo da notícia" });
const titulo = (page: Page) => page.locator("#noticia-titulo");
const barra = (page: Page) => page.getByRole("toolbar", { name: "Formatação do texto" });

async function aguardarEditor(page: Page) {
  await expect(corpo(page)).toBeVisible();
  await expect(barra(page).getByRole("button", { name: "Negrito" })).not.toHaveAttribute("aria-disabled", "true");
}

const rascunho = noticiaSeedRascunho();

/** Chaves de backup local guardadas pelo editor (`arq-admin-noticia:*`). */
const chavesDeBackup = (page: Page) =>
  page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith("arq-admin-noticia:")));

function p95(valores: number[]): number {
  const ordenado = [...valores].sort((a, b) => a - b);
  return ordenado[Math.max(0, Math.ceil(ordenado.length * 0.95) - 1)];
}

test.describe("Resiliência do editor de notícias (Spec 027)", () => {
  let api: ApiFake;

  test.beforeEach(async ({ page }) => {
    api = await mockAdminApi(page, { noticias: [noticiaSeedDocumento(), rascunho] });
  });

  test("AC-027-004: digitar não chama /admin/noticias; só salvar grava", async ({ page }) => {
    await login(page, "/admin/noticias/nova");
    await aguardarEditor(page);
    const antes = api.requisicoes.filter((r) => r.path.startsWith("/admin/noticias")).length;

    await titulo(page).pressSequentially("Título digitado devagar", { delay: 15 });
    await page.locator("#noticia-resumo").pressSequentially("Resumo digitado", { delay: 15 });
    await corpo(page).click();
    await page.keyboard.type("Corpo digitado sem salvar.", { delay: 15 });
    await page.locator("#noticia-tag").fill("Tag");

    // Espera mais que o atraso do backup local (2 s): ainda assim nada vai ao servidor.
    await expect.poll(() => chavesDeBackup(page), { timeout: 8_000 }).toContain("arq-admin-noticia:nova");
    await page.waitForTimeout(1_000);
    expect(api.requisicoes.filter((r) => r.path.startsWith("/admin/noticias")).length).toBe(antes);
    expect(api.contagem("POST", "/admin/noticias")).toBe(0);
    expect(api.contagem("PUT", "/admin/noticias")).toBe(0);
    await expect(page.getByText("Alterações não salvas")).toBeVisible();

    await page.getByRole("button", { name: "Salvar rascunho" }).click();
    await expect.poll(() => api.contagem("POST", "/admin/noticias")).toBe(1);
  });

  test("AC-027-012: alterações não salvas + reload oferecem restaurar e devolvem o texto", async ({ page }) => {
    // O aviso padrão de saída (beforeunload) é aceito para o reload prosseguir.
    page.on("dialog", (dialogo) => void dialogo.accept());

    await login(page, "/admin/noticias/nova");
    await aguardarEditor(page);
    await titulo(page).fill("Título que não pode se perder");
    await corpo(page).click();
    await page.keyboard.type("Texto longo do corpo que precisa sobreviver ao reload.");
    await expect.poll(() => chavesDeBackup(page), { timeout: 8_000 }).toContain("arq-admin-noticia:nova");

    await page.reload();
    await aguardarEditor(page);

    await expect(page.getByText("Encontramos alterações não salvas")).toBeVisible();
    // Antes de restaurar o editor está vazio; o aviso não vaza nenhum token ou dado ao servidor.
    await expect(titulo(page)).toHaveValue("");
    await page.getByRole("button", { name: "Restaurar" }).click();

    await expect(titulo(page)).toHaveValue("Título que não pode se perder");
    await expect(corpo(page)).toContainText("Texto longo do corpo que precisa sobreviver ao reload.");
    await expect(page.getByText("Encontramos alterações não salvas")).toHaveCount(0);
    await expect(page.getByText("Alterações não salvas")).toBeVisible();
  });

  test("AC-027-012: Descartar remove a cópia local", async ({ page }) => {
    page.on("dialog", (dialogo) => void dialogo.accept());
    await login(page, `/admin/noticias/${rascunho.publicId}`);
    await aguardarEditor(page);
    await titulo(page).fill("Alteração que será descartada");
    await expect.poll(() => chavesDeBackup(page), { timeout: 8_000 }).toContain(`arq-admin-noticia:${rascunho.publicId}`);

    await page.reload();
    await aguardarEditor(page);
    await expect(page.getByText("Encontramos alterações não salvas")).toBeVisible();
    await page.getByRole("button", { name: "Descartar" }).click();

    await expect(page.getByText("Encontramos alterações não salvas")).toHaveCount(0);
    await expect(titulo(page)).toHaveValue(rascunho.titulo);
    expect(await chavesDeBackup(page)).toEqual([]);
  });

  test("AC-027-011: PUT 409 abre o diálogo de conflito e 'Manter meu texto' preserva o texto local", async ({ page }) => {
    await login(page, `/admin/noticias/${rascunho.publicId}`);
    await aguardarEditor(page);

    await titulo(page).fill("Meu título local");
    await corpo(page).click();
    await page.keyboard.press("Control+End");
    await page.keyboard.type(" Complemento escrito por mim.");

    api.conflitoNoProximoPut = true;
    await page.getByRole("button", { name: "Salvar rascunho" }).click();

    const dialogo = page.getByRole("dialog", { name: "Outra pessoa salvou esta notícia enquanto você editava" });
    await expect(dialogo).toBeVisible();
    // Mostra as diferenças por campo: a versão do usuário e a versão salva.
    const tabela = dialogo.getByRole("table", { name: "Diferenças entre as versões" });
    await expect(tabela).toContainText("Meu título local");
    await expect(tabela).toContainText("(editado por outra pessoa)");

    await dialogo.getByRole("button", { name: "Manter meu texto" }).click();
    await expect(dialogo).toBeHidden();
    await expect(titulo(page)).toHaveValue("Meu título local");
    await expect(corpo(page)).toContainText("Complemento escrito por mim.");
    await expect(page.getByText("Alterações não salvas")).toBeVisible();

    // Salvar de novo grava o texto local sobre a versão nova do servidor.
    await page.getByRole("button", { name: "Salvar rascunho" }).click();
    await expect(page.getByText("Tudo salvo")).toBeVisible();
    const puts = api.requisicoesDe("PUT", "/admin/noticias/");
    expect(puts).toHaveLength(2);
    expect(JSON.parse(puts[1].body as string).versao).toBe(rascunho.versao + 1);
    expect(api.noticias.get(rascunho.publicId)!.titulo).toBe("Meu título local");
    expect(api.noticias.get(rascunho.publicId)!.conteudo).toContain("Complemento escrito por mim.");
  });

  test("AC-027-011: 'Usar a versão salva' só descarta o texto local por escolha explícita", async ({ page }) => {
    await login(page, `/admin/noticias/${rascunho.publicId}`);
    await aguardarEditor(page);
    await titulo(page).fill("Texto local que será trocado");

    api.conflitoNoProximoPut = true;
    await page.getByRole("button", { name: "Salvar rascunho" }).click();
    const dialogo = page.getByRole("dialog", { name: "Outra pessoa salvou esta notícia enquanto você editava" });
    await expect(dialogo).toBeVisible();
    // Nada foi perdido enquanto o diálogo está aberto.
    await expect(titulo(page)).toHaveValue("Texto local que será trocado");

    await dialogo.getByRole("button", { name: "Usar a versão salva" }).click();
    await expect(dialogo).toBeHidden();
    await expect(titulo(page)).toHaveValue(`${rascunho.titulo} (editado por outra pessoa)`);
    await expect(page.getByText("Tudo salvo")).toBeVisible();
  });

  test("AC-027-013: navegação interna com alterações pede 'Sair sem salvar?'", async ({ page }) => {
    await login(page, `/admin/noticias/${rascunho.publicId}`);
    await aguardarEditor(page);
    await titulo(page).fill("Título editado e não salvo");

    // A saída da aba também é protegida (beforeunload cancelável).
    const protegido = await page.evaluate(() => {
      const evento = new Event("beforeunload", { cancelable: true });
      window.dispatchEvent(evento);
      return evento.defaultPrevented;
    });
    expect(protegido).toBe(true);

    await page.getByRole("link", { name: "Voltar para Notícias" }).click();
    const dialogo = page.getByRole("dialog", { name: "Sair sem salvar?" });
    await expect(dialogo).toBeVisible();
    // Uma cópia local é gravada antes de qualquer saída.
    expect(await chavesDeBackup(page)).toContain(`arq-admin-noticia:${rascunho.publicId}`);

    await dialogo.getByRole("button", { name: "Continuar editando" }).click();
    await expect(dialogo).toBeHidden();
    await expect(page).toHaveURL(new RegExp(`/admin/noticias/${rascunho.publicId}$`));
    await expect(titulo(page)).toHaveValue("Título editado e não salvo");

    // Também vale para o menu lateral.
    await page.getByRole("navigation", { name: "Menu do painel" }).getByRole("link", { name: "Contatos" }).click();
    await expect(page.getByRole("dialog", { name: "Sair sem salvar?" })).toBeVisible();
    await page.getByRole("button", { name: "Sair mesmo assim" }).click();
    await expect(page).toHaveURL(/\/admin\/contatos/);
    await expect(page.getByRole("heading", { level: 1, name: "Contatos" })).toBeVisible();
    expect(api.contagem("PUT", "/admin/noticias/")).toBe(0);
  });

  test("AC-027-012: sem conexão o texto permanece e o salvamento funciona ao voltar", async ({ page }) => {
    await login(page, `/admin/noticias/${rascunho.publicId}`);
    await aguardarEditor(page);
    await titulo(page).fill("Editado sem conexão");

    api.semRede = true;
    await page.getByRole("button", { name: "Salvar rascunho" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "Suas alterações continuam guardadas neste navegador" })).toBeVisible();
    await expect(titulo(page)).toHaveValue("Editado sem conexão");
    expect(await chavesDeBackup(page)).toContain(`arq-admin-noticia:${rascunho.publicId}`);

    api.semRede = false;
    await page.getByRole("button", { name: "Salvar rascunho" }).click();
    await expect(page.getByText("Tudo salvo")).toBeVisible();
    expect(api.noticias.get(rascunho.publicId)!.titulo).toBe("Editado sem conexão");
  });

  test("AC-027-012: sessão expirada ao salvar volta ao login e a cópia local é recuperada", async ({ page }) => {
    await login(page, `/admin/noticias/${rascunho.publicId}`);
    await aguardarEditor(page);
    await titulo(page).fill("Texto escrito com a sessão prestes a expirar");

    // O servidor passa a rejeitar o token e o refresh.
    api.cookieRefresh = false;
    api.tokenAtual = null;
    await page.getByRole("button", { name: "Salvar rascunho" }).click();
    await expect(page).toHaveURL(/\/admin\/login\?destino=/);
    expect(await chavesDeBackup(page)).toContain(`arq-admin-noticia:${rascunho.publicId}`);

    await login(page, `/admin/noticias/${rascunho.publicId}`);
    await aguardarEditor(page);
    await expect(page.getByText("Encontramos alterações não salvas")).toBeVisible();
    await page.getByRole("button", { name: "Restaurar" }).click();
    await expect(titulo(page)).toHaveValue("Texto escrito com a sessão prestes a expirar");
  });

  test("AC-027-013: latência tecla→DOM no título e no corpo (p95 < 100 ms)", async ({ page }) => {
    test.slow();
    await login(page, `/admin/noticias/${noticiaSeedDocumento().publicId}`);
    await aguardarEditor(page);
    await expect(page.locator("figure[data-figura]")).toHaveCount(1);

    /** Mede, a cada keydown, o tempo até a primeira mutação do DOM observado e até o quadro seguinte. */
    const instalar = (seletor: string, chave: string) =>
      page.evaluate(
        ([sel, nome]) => {
          const alvo = document.querySelector(sel);
          if (!alvo) throw new Error(`alvo ausente: ${sel}`);
          const w = window as unknown as Record<string, { dom: number[]; frame: number[] }>;
          w[nome] = { dom: [], frame: [] };
          let t0: number | null = null;
          document.addEventListener(
            "keydown",
            () => {
              t0 = performance.now();
            },
            true,
          );
          new MutationObserver(() => {
            if (t0 === null) return;
            const inicio = t0;
            t0 = null;
            w[nome].dom.push(performance.now() - inicio);
            requestAnimationFrame(() => w[nome].frame.push(performance.now() - inicio));
          }).observe(alvo, { subtree: true, childList: true, characterData: true });
        },
        [seletor, chave],
      );
    const ler = (chave: string) =>
      page.evaluate((nome) => (window as unknown as Record<string, { dom: number[]; frame: number[] }>)[nome], chave);

    const frase = "abcdefghij klmnopqrst uvwxyz 12345";
    const teclas = 30;

    // Título: o contador "n/200" é reescrito pelo React a cada tecla.
    await titulo(page).focus();
    await page.keyboard.press("Control+End");
    await instalar('[data-variante="titulo"] .campo-contador', "__latTitulo");
    await page.keyboard.type(frase.slice(0, teclas), { delay: 40 });
    await expect(titulo(page)).toHaveValue(new RegExp(`${frase.slice(0, teclas)}$`));
    await page.waitForTimeout(300);
    const tituloMs = await ler("__latTitulo");

    // Corpo: observa o conteúdo editável do Tiptap.
    await corpo(page).focus();
    await page.keyboard.press("Control+Home");
    await page.keyboard.press("End");
    await instalar(".ProseMirror", "__latCorpo");
    await page.keyboard.type(frase.slice(0, teclas), { delay: 40 });
    await expect(corpo(page)).toContainText(frase.slice(0, teclas));
    await page.waitForTimeout(300);
    const corpoMs = await ler("__latCorpo");

    const resumo = (ms: { dom: number[]; frame: number[] }) => ({
      n: ms.dom.length,
      domP95: Math.round(p95(ms.dom) * 10) / 10,
      domMax: Math.round(Math.max(...ms.dom) * 10) / 10,
      frameP95: Math.round(p95(ms.frame) * 10) / 10,
    });
    const rTitulo = resumo(tituloMs);
    const rCorpo = resumo(corpoMs);
    console.log(`LATENCIA titulo=${JSON.stringify(rTitulo)} corpo=${JSON.stringify(rCorpo)}`);
    test.info().annotations.push({ type: "latencia", description: JSON.stringify({ titulo: rTitulo, corpo: rCorpo }) });

    expect(rTitulo.n).toBeGreaterThanOrEqual(teclas - 2);
    expect(rCorpo.n).toBeGreaterThanOrEqual(teclas - 2);
    expect(rTitulo.domP95).toBeLessThan(100);
    expect(rCorpo.domP95).toBeLessThan(100);
    // Até o quadro seguinte (inclui o trabalho de renderização do React) também dentro do orçamento.
    expect(rTitulo.frameP95).toBeLessThan(100);
    expect(rCorpo.frameP95).toBeLessThan(100);
  });

  test("AC-027-001: tipografia do canvas do editor = tipografia da página pública", async ({ page }) => {
    const seed = noticiaSeedDocumento();
    const medir = (raiz: string, alvos: Record<string, string>) =>
      page.evaluate(
        ([base, seletores]) => {
          const resultado: Record<string, Record<string, string>> = {};
          for (const [nome, seletor] of Object.entries(seletores)) {
            const el = document.querySelector(`${base} ${seletor}`) ?? document.querySelector(seletor);
            if (!el) throw new Error(`não encontrado: ${seletor}`);
            const cs = getComputedStyle(el);
            resultado[nome] = {
              fontFamily: cs.fontFamily,
              fontSize: cs.fontSize,
              fontWeight: cs.fontWeight,
              lineHeight: cs.lineHeight,
              letterSpacing: cs.letterSpacing,
              textAlign: cs.textAlign,
            };
          }
          return resultado;
        },
        [raiz, alvos] as [string, Record<string, string>],
      );

    // Editor.
    await login(page, `/admin/noticias/${seed.publicId}`);
    await aguardarEditor(page);
    await expect(titulo(page)).toHaveValue(seed.titulo);
    // Com o painel de detalhes recolhido o quadro passa de 900 px e usa o mesmo layout largo da página pública.
    await page.getByRole("button", { name: "Fechar detalhes da notícia" }).click();
    await expect.poll(async () => (await page.getByTestId("quadro-previa").boundingBox())!.width).toBeGreaterThan(1000);
    const editor = await medir('[data-testid="quadro-previa"]', {
      h1: "h1",
      campoTitulo: "h1 textarea",
      paragrafo: ".ProseMirror > p",
      subtitulo: ".ProseMirror h2",
    });

    // Página pública (mesma largura de janela).
    await page.goto(`/noticias/${SLUG_DOCUMENTO}`);
    await expect(page.getByRole("heading", { level: 1, name: seed.titulo })).toBeVisible();
    const publico = await medir("body", {
      h1: "h1",
      campoTitulo: "h1",
      paragrafo: "article > p",
      subtitulo: "article h2",
    });

    expect(editor.h1).toEqual(publico.h1);
    // O campo editável herda exatamente a tipografia do <h1> público.
    expect(editor.campoTitulo.fontFamily).toBe(publico.campoTitulo.fontFamily);
    expect(editor.campoTitulo.fontSize).toBe(publico.campoTitulo.fontSize);
    expect(editor.campoTitulo.fontWeight).toBe(publico.campoTitulo.fontWeight);
    expect(editor.campoTitulo.lineHeight).toBe(publico.campoTitulo.lineHeight);
    expect(editor.paragrafo).toEqual(publico.paragrafo);
    expect(editor.subtitulo).toEqual(publico.subtitulo);
    expect(editor.h1.fontFamily).toBeTruthy();
    expect(Number.parseFloat(editor.paragrafo.fontSize)).toBeGreaterThan(14);
  });
});
