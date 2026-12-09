import { readFileSync } from "node:fs";
import { test, expect, type Page } from "@playwright/test";
import {
  login,
  mockAdminApi,
  PROTOCOLO_EM_ATENDIMENTO,
  PROTOCOLO_FALHA,
  PROTOCOLO_RECEBIDA,
  PROTOCOLO_RECEBIDA_2,
  type ApiFake,
} from "./fixtures/admin";

const curto = (protocolo: string) => protocolo.slice(0, 8).toUpperCase();
const estado = (page: Page) => page.getByRole("combobox", { name: "Estado do atendimento" });
const menu = (page: Page) => page.getByRole("navigation", { name: "Menu do painel" });

async function escolher(page: Page, combo: string, opcao: string) {
  await page.getByRole("combobox", { name: combo }).click();
  await page.getByRole("option", { name: opcao, exact: true }).click();
}

test.describe("Painel de contatos (Spec 028)", () => {
  let api: ApiFake;

  test.beforeEach(async ({ page }) => {
    api = await mockAdminApi(page);
  });

  test("AC-028-001/013: lista destaca RECEBIDA e o menu mostra a contagem de novas", async ({ page }) => {
    await login(page, "/admin/contatos");

    await expect(page.getByRole("heading", { level: 1, name: "Contatos" })).toBeVisible();
    const tabela = page.getByRole("table", { name: "Contatos recebidos" });
    await expect(tabela.locator("tbody tr")).toHaveCount(4);

    // Mais recentes primeiro; só as RECEBIDA têm selo "Novo" e marcador de destaque.
    await expect(tabela.locator("tbody tr").first()).toContainText(curto(PROTOCOLO_RECEBIDA));
    const novas = tabela.locator('tbody tr[data-novo="true"]');
    await expect(novas).toHaveCount(2);
    await expect(novas.nth(0)).toContainText("Novo");
    await expect(novas.nth(0)).toContainText("Recebida");
    await expect(tabela.locator("tbody tr:not([data-novo])")).toHaveCount(2);
    await expect(tabela.locator("tbody tr:not([data-novo]) >> text=Novo")).toHaveCount(0);

    // Linha destacada em negrito, não destacada em peso normal.
    const pesoNova = await novas.first().locator("td").nth(2).evaluate((el) => getComputedStyle(el).fontWeight);
    const pesoOutra = await tabela.locator("tbody tr:not([data-novo])").first().locator("td").nth(2).evaluate((el) => getComputedStyle(el).fontWeight);
    expect(Number(pesoNova)).toBeGreaterThan(Number(pesoOutra));

    // Menu: nome acessível com a contagem e selo visual.
    const itemContatos = menu(page).getByRole("link", { name: "Contatos, 2 novos" });
    await expect(itemContatos).toBeVisible();
    await expect(itemContatos).toContainText("2");

    // Dados pessoais exibidos só na tela; nenhum fica em storage.
    const guardado = await page.evaluate(() => JSON.stringify({ ...localStorage }) + JSON.stringify({ ...sessionStorage }));
    expect(guardado).not.toContain("maria.souza@example.com");
  });

  test("AC-028-002: filtros ficam na URL, restauram ao recarregar e limpam", async ({ page }) => {
    await login(page, "/admin/contatos");
    const tabela = page.getByRole("table", { name: "Contatos recebidos" });
    await expect(tabela.locator("tbody tr")).toHaveCount(4);

    await escolher(page, "Estado do atendimento", "Recebida");
    await expect(page).toHaveURL(/[?&]status=RECEBIDA/);
    await expect(tabela.locator("tbody tr")).toHaveCount(2);
    await expect(page.getByText("2 contatos com estes filtros")).toBeVisible();

    await escolher(page, "Motivo", "Revenda");
    await expect(page).toHaveURL(/[?&]motivo=REVENDA/);
    await expect(tabela.locator("tbody tr")).toHaveCount(1);
    await expect(tabela).toContainText(curto(PROTOCOLO_RECEBIDA_2));

    // O servidor recebe os mesmos filtros.
    const ultima = api.requisicoesDe("GET", "/admin/contatos").filter((r) => r.path === "/admin/contatos").at(-1)!;
    expect(ultima.search).toContain("status=RECEBIDA");
    expect(ultima.search).toContain("motivo=REVENDA");

    // Período: datas locais viram instantes de Brasília (UTC-3).
    await page.locator("#filtro-de").fill("2026-09-09");
    await expect(page).toHaveURL(/[?&]de=2026-09-09/);
    await expect.poll(() => api.requisicoes.at(-1)?.search ?? "").toContain("inicio=2026-09-09T03%3A00%3A00.000Z");

    // Recarregar mantém os filtros (e a sessão).
    await page.reload();
    await expect(page.getByRole("combobox", { name: "Estado do atendimento" })).toContainText("Recebida");
    await expect(page.getByRole("combobox", { name: "Motivo" })).toContainText("Revenda");
    await expect(page.locator("#filtro-de")).toHaveValue("2026-09-09");
    await expect(tabela.locator("tbody tr")).toHaveCount(1);

    // Sem resultados: mensagem e limpeza.
    await escolher(page, "Estado do e-mail", "Falhou");
    await expect(page.getByText("Nenhum contato com estes filtros.")).toBeVisible();
    await page.getByRole("button", { name: "Limpar filtros" }).first().click();
    await expect(page).toHaveURL(/\/admin\/contatos$/);
    await expect(tabela.locator("tbody tr")).toHaveCount(4);
  });

  test("AC-028-003/004/013: abrir o detalhe, mudar para EM_ATENDIMENTO e CONCLUIDA atualiza lista e menu", async ({ page }) => {
    await login(page, "/admin/contatos");
    await expect(menu(page).getByRole("link", { name: "Contatos, 2 novos" })).toBeVisible();

    await page.getByRole("link", { name: `Abrir contato ${curto(PROTOCOLO_RECEBIDA)}` }).click();
    await expect(page).toHaveURL(new RegExp(`/admin/contatos/${PROTOCOLO_RECEBIDA}`));
    await expect(page.getByRole("heading", { level: 1, name: "Contato" })).toBeVisible();
    await expect(page.getByText(`Protocolo ${PROTOCOLO_RECEBIDA}`)).toBeVisible();
    await expect(page.getByText("Maria Souza")).toBeVisible();
    await expect(page.getByText("Gostaria de um orçamento para 500 hectares.")).toBeVisible();
    await expect(estado(page)).toContainText("Recebida");

    await escolher(page, "Estado do atendimento", "Em atendimento");
    await expect(page.getByText("Estado alterado para Em atendimento")).toBeVisible();
    await expect(estado(page)).toContainText("Em atendimento");
    const patch = api.requisicoesDe("PATCH", `/admin/contatos/${PROTOCOLO_RECEBIDA}/status`);
    expect(patch).toHaveLength(1);
    expect(JSON.parse(patch[0].body as string)).toEqual({ status: "EM_ATENDIMENTO", versao: 0 });
    await expect(menu(page).getByRole("link", { name: "Contatos, 1 novo" })).toBeVisible();

    await escolher(page, "Estado do atendimento", "Concluída");
    await expect(page.getByText("Estado alterado para Concluída")).toBeVisible();
    expect(JSON.parse(api.requisicoesDe("PATCH", "/admin/contatos/")[1].body as string)).toEqual({ status: "CONCLUIDA", versao: 1 });

    // Volta à lista: a linha deixou de ser "nova".
    await page.getByRole("link", { name: "Voltar para contatos" }).click();
    await expect(page).toHaveURL(/\/admin\/contatos$/);
    const linha = page.locator("tbody tr").filter({ hasText: curto(PROTOCOLO_RECEBIDA) });
    await expect(linha).toContainText("Concluída");
    await expect(linha).not.toHaveAttribute("data-novo", "true");
  });

  test("AC-028-004: 409 ao mudar o estado mostra o aviso de conflito e atualiza os dados", async ({ page }) => {
    await login(page, `/admin/contatos/${PROTOCOLO_RECEBIDA_2}`);
    await expect(estado(page)).toContainText("Recebida");

    api.conflitoNoProximoPatchContato = true;
    await escolher(page, "Estado do atendimento", "Em atendimento");

    await expect(page.getByRole("alert").filter({ hasText: "Outra pessoa alterou este contato. Os dados foram atualizados." })).toBeVisible();
    // Os dados foram recarregados: o servidor havia cancelado a solicitação.
    await expect(estado(page)).toContainText("Cancelada");
  });

  test("AC-028-005: e-mail com FALHA oferece 'Reenviar e-mail' e o estado muda depois", async ({ page }) => {
    // Só aparece quando a notificação falhou.
    await login(page, `/admin/contatos/${PROTOCOLO_RECEBIDA}`);
    await expect(page.getByText("Enviado", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Reenviar e-mail" })).toHaveCount(0);

    await page.goto(`/admin/contatos/${PROTOCOLO_FALHA}`);
    await expect(page.getByText("Falhou", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Reenviar e-mail" }).click();

    await expect(page.getByText("Reenvio solicitado. Vamos conferir o estado do e-mail em instantes.")).toBeVisible();
    expect(api.requisicoesDe("POST", `/admin/contatos/${PROTOCOLO_FALHA}/reprocessar-email`)).toHaveLength(1);
    // Depois de ~3 s o estado é conferido de novo e o botão some.
    await expect(page.getByText("Enviado", { exact: true })).toBeVisible({ timeout: 10_000 });
    await expect(page.getByRole("button", { name: /Reenviar e-mail|Reenviando e-mail/ })).toHaveCount(0);
  });

  test("AC-028-006: atalhos de e-mail e WhatsApp com os links esperados", async ({ page }) => {
    await login(page, `/admin/contatos/${PROTOCOLO_RECEBIDA}`);

    const email = page.getByRole("link", { name: "Responder por e-mail" });
    const assunto = encodeURIComponent(`Arqueatec — protocolo ${PROTOCOLO_RECEBIDA}`);
    await expect(email).toHaveAttribute("href", `mailto:maria.souza@example.com?subject=${assunto}`);
    await expect(email).toHaveAttribute("target", "_blank");
    expect(await email.getAttribute("rel")).toContain("noopener");
    // A mensagem do solicitante nunca entra no link.
    expect(await email.getAttribute("href")).not.toContain("hectares");

    const whats = page.getByRole("link", { name: "WhatsApp" });
    await expect(whats).toHaveAttribute("href", "https://wa.me/5565999991234");
    await expect(whats).toHaveAttribute("target", "_blank");
    expect(await whats.getAttribute("rel")).toContain("noopener");

    // Sem telefone: apenas o e-mail.
    await page.goto(`/admin/contatos/${PROTOCOLO_EM_ATENDIMENTO}`);
    await expect(page.getByRole("link", { name: "Responder por e-mail" })).toBeVisible();
    await expect(page.getByRole("link", { name: "WhatsApp" })).toHaveCount(0);
  });

  test("AC-028-008/009: exportação exige 'Entendi', baixa o CSV e envia os filtros ativos", async ({ page }) => {
    await login(page, "/admin/contatos?status=RECEBIDA&email=ENVIADO");
    await expect(page.getByRole("table", { name: "Contatos recebidos" }).locator("tbody tr")).toHaveCount(2);

    await page.getByRole("button", { name: "Exportar CSV" }).click();
    const dialogo = page.getByRole("dialog", { name: "Exportar contatos em CSV" });
    await expect(dialogo).toContainText("Este arquivo contém dados pessoais");
    await expect(dialogo.getByRole("list", { name: "Filtros aplicados" })).toContainText("Estado do atendimento: Recebida");
    await expect(dialogo.getByRole("list", { name: "Filtros aplicados" })).toContainText("Estado do e-mail: Enviado");

    // Sem marcar "Entendi" nada é baixado.
    await dialogo.getByRole("button", { name: "Baixar CSV" }).click();
    await expect(dialogo.getByText("Marque “Entendi” para baixar o arquivo.")).toBeVisible();
    expect(api.requisicoesDe("GET", "/admin/contatos/exportacao")).toHaveLength(0);

    await dialogo.getByRole("checkbox", { name: "Entendi" }).check();
    const [download] = await Promise.all([page.waitForEvent("download"), dialogo.getByRole("button", { name: "Baixar CSV" }).click()]);

    expect(download.suggestedFilename()).toMatch(/^contatos-\d{4}-\d{2}-\d{2}\.csv$/);
    const csv = readFileSync(await download.path(), "utf8");
    expect(csv.split("\n")[0]).toContain("protocolo");
    expect(csv).toContain(PROTOCOLO_RECEBIDA);
    expect(csv).toContain(PROTOCOLO_RECEBIDA_2);
    expect(csv).not.toContain(PROTOCOLO_FALHA);
    expect(csv).not.toContain(PROTOCOLO_EM_ATENDIMENTO);

    const exportacao = api.requisicoesDe("GET", "/admin/contatos/exportacao");
    expect(exportacao).toHaveLength(1);
    expect(exportacao[0].search).toContain("status=RECEBIDA");
    expect(exportacao[0].search).toContain("emailStatus=ENVIADO");
    expect(exportacao[0].headers["accept"]).toBe("text/csv");
    expect(exportacao[0].headers["authorization"]).toBe(`Bearer ${api.tokenAtual}`);

    await expect(dialogo).toBeHidden();
    await expect(page.getByText("Arquivo de contatos baixado")).toBeVisible();
  });

  test("AC-028-010: em 375 px a lista vira cartões empilhados, sem rolagem horizontal", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await login(page, "/admin/contatos");

    const cartoes = page.getByRole("list", { name: "Contatos recebidos" });
    await expect(cartoes).toBeVisible();
    await expect(page.getByRole("table")).toHaveCount(0);
    const itens = cartoes.locator(":scope > li");
    await expect(itens).toHaveCount(4);

    // Empilhados: cada cartão abaixo do anterior e na mesma largura.
    const caixas = await itens.evaluateAll((els) => els.map((el) => el.getBoundingClientRect()).map((r) => ({ x: r.x, y: r.y, w: r.width })));
    for (let i = 1; i < caixas.length; i += 1) {
      expect(caixas[i].y).toBeGreaterThan(caixas[i - 1].y);
      expect(Math.abs(caixas[i].x - caixas[0].x)).toBeLessThan(1);
      expect(Math.abs(caixas[i].w - caixas[0].w)).toBeLessThan(1);
    }
    await expect(itens.first()).toHaveAttribute("data-novo", "true");
    await expect(itens.first()).toContainText("Novo");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

    // Alvos de toque de pelo menos 44 px.
    const link = page.getByRole("link", { name: `Abrir contato ${curto(PROTOCOLO_RECEBIDA)}` });
    expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44);

    // Detalhe e diálogo de exportação também cabem.
    await link.click();
    await expect(page.getByRole("heading", { level: 1, name: "Contato" })).toBeVisible();
    await expect(page.getByRole("link", { name: "WhatsApp" })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

    await page.goto("/admin/contatos");
    await page.getByRole("button", { name: "Exportar CSV" }).click();
    const dialogo = page.getByRole("dialog", { name: "Exportar contatos em CSV" });
    await expect(dialogo).toBeVisible();
    const caixa = (await dialogo.boundingBox())!;
    expect(caixa.x).toBeGreaterThanOrEqual(0);
    expect(caixa.x + caixa.width).toBeLessThanOrEqual(375);
  });
});
