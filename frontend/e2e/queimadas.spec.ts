import { test, expect } from "@playwright/test";
import {
  MOCK_PAINEL_BRASIL,
  MOCK_ESTADOS,
  MOCK_MUNICIPIOS_MT,
  MOCK_FOCOS_MT,
} from "./fixtures/queimadas";

test.describe("Experiência Pública QueimadasR (Spec 022)", () => {
  test.beforeEach(async ({ page }) => {
    // Interceptar e mockar rotas da API centralizada Arqueatec
    await page.route("**/api/v1/public/queimadas/painel*", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(MOCK_PAINEL_BRASIL),
      });
    });

    await page.route("**/api/v1/public/queimadas/territorios/estados*", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(MOCK_ESTADOS),
      });
    });

    await page.route("**/api/v1/public/queimadas/territorios/estados/*/municipios*", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(MOCK_MUNICIPIOS_MT),
      });
    });

    await page.route("**/api/v1/public/queimadas/focos*", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(MOCK_FOCOS_MT),
      });
    });
  });

  test("AC-001: deve abrir página própria com H1 único e item de menu ativo", async ({ page }) => {
    await page.goto("/queimadas");

    // Verificar item de menu ativo
    const activeLink = page.locator('a[href="/queimadas"][aria-current="page"]').first();
    await expect(activeLink).toHaveAttribute("aria-current", "page");

    // Exatamente um H1 na página
    const h1 = page.locator("h1");
    await expect(h1).toHaveCount(1);
    await expect(h1).toContainText("Queimadas");
  });

  test("AC-002: deve sincronizar a janela temporal selecionada na URL", async ({ page }) => {
    await page.goto("/queimadas");

    // Clicar no botão da janela de 90 dias
    const btn90 = page.getByRole("radio", { name: /janela móvel de 90 dias/i });
    await btn90.click();

    // URL deve conter janelaDias=90
    await expect(page).toHaveURL(/janelaDias=90/);

    // Clicar no botão de 24h
    const btn24h = page.getByRole("radio", { name: /janela móvel de 24h/i });
    await btn24h.click();
    await expect(page).toHaveURL(/janelaDias=1/);
  });

  test("AC-003: deve permitir seleção territorial e atualização coerente", async ({ page }) => {
    await page.goto("/queimadas");

    // Selecionar Estado MT
    const estadoSelect = page.locator("#select-estado");
    await estadoSelect.click();
    await page.getByRole("option", { name: /mato grosso/i }).click();

    // URL atualizada com estadoId=51
    await expect(page).toHaveURL(/estadoId=51/);

    // Botão Voltar para Visão Brasil aparece
    const btnVoltarBrasil = page.getByRole("button", { name: /visão brasil/i });
    await expect(btnVoltarBrasil).toBeVisible();
    await btnVoltarBrasil.click();

    // URL sem estadoId
    await expect(page).not.toHaveURL(/estadoId=51/);
  });

  test("AC-003: deve inicializar o mapa sem chave externa e carregar os focos do estado", async ({ page }) => {
    await page.goto("/queimadas");

    await expect(page.locator(".maplibregl-canvas")).toBeVisible();
    await expect(page.locator(".maplibre-uf-marker-wrapper")).toHaveCount(4);

    await page.locator("#select-estado").click();
    await page.getByRole("option", { name: /mato grosso/i }).click();

    await expect(page.getByText(/2 focos mapeados/i)).toBeVisible();
    await expect(page.getByText(/api key required/i)).toHaveCount(0);
  });

  test("AC-003: deve preservar a altura do mapa após navegação interna da SPA", async ({ page }) => {
    await page.goto("/home");
    await page.locator('a[href="/queimadas"]').first().click();
    await expect(page).toHaveURL(/\/queimadas/);

    const host = page.getByTestId("fire-map-canvas-host");
    await expect(host).toBeVisible();
    await expect(page.locator(".maplibregl-canvas")).toBeVisible();

    const dimensoes = await host.evaluate((element) => {
      const hostRect = element.getBoundingClientRect();
      const parentRect = element.parentElement?.getBoundingClientRect();
      return {
        alturaHost: Math.round(hostRect.height),
        alturaPai: Math.round(parentRect?.height ?? 0),
      };
    });

    expect(dimensoes.alturaHost).toBeGreaterThanOrEqual(400);
    expect(dimensoes.alturaHost).toBe(dimensoes.alturaPai);
  });

  test("AC-004 e AC-005: deve exibir cards de métricas, hectares e painel metodológico", async ({ page }) => {
    await page.goto("/queimadas");

    // Verificar card de total de focos
    await expect(page.getByText("18.450")).toBeVisible();
    await expect(page.getByText("615,00")).toBeVisible();
    await expect(page.getByText("340.000 ha")).toBeVisible();

    // Verificar painel metodológico
    await expect(
      page.getByRole("heading", { name: /metodologia, fontes de dados e atribuições oficiais/i })
    ).toBeVisible();
  });

  test("AC-006: layout responsivo não deve apresentar rolagem horizontal no mobile (375px)", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto("/queimadas");

    // Avaliar largura de scroll contra largura da janela
    const hasHorizontalScroll = await page.evaluate(() => {
      return document.documentElement.scrollWidth > document.documentElement.clientWidth;
    });

    expect(hasHorizontalScroll).toBe(false);
  });
});
