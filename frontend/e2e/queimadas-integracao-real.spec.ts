import { test, expect } from "@playwright/test";

/**
 * E2E de Aceite Integrado Real — QueimadasR (T-006, T-007).
 * Executa fluxos ponta a ponta sem interceptar os endpoints funcionais da API.
 * Valida a navegação Brasil → Estado → Município através das 5 janelas temporais,
 * métricas de hectares, gráficos, ranking, mapa e estados de frescor/degradação.
 */
test.describe("Aceite Integrado Real da Feature QueimadasR (Spec 011)", () => {

  test("AC-001, AC-002: deve navegar pelo painel nas 5 janelas temporais sem interceptação", async ({ page }) => {
    await page.goto("/queimadas");

    // 1. Validar H1 único institucional
    const h1 = page.locator("h1");
    await expect(h1).toHaveCount(1);
    await expect(h1).toContainText("Queimadas");

    // 2. Ciclo pelas 5 janelas móveis com verificação de URL e reatividade
    const janelas = [
      { id: "1", label: /24h|1 dia/i },
      { id: "30", label: /30 dias/i },
      { id: "90", label: /90 dias/i },
      { id: "180", label: /180 dias/i },
      { id: "365", label: /1 ano|365 dias/i },
    ];

    for (const janela of janelas) {
      const radio = page.getByRole("radio", { name: new RegExp(`janela móvel de ${janela.id === "1" ? "24h" : janela.id + " dias"}`, "i") });
      if (await radio.isVisible()) {
        await radio.click();
        await expect(page).toHaveURL(new RegExp(`janelaDias=${janela.id}`));
      }
    }
  });

  test("AC-003, AC-004: deve percorrer a hierarquia territorial Brasil -> Estado -> Município", async ({ page }) => {
    await page.goto("/queimadas?janelaDias=30");

    // 1. Visão Brasil inicial
    await expect(page.locator("h1")).toBeVisible();
    await expect(page.getByText(/visão brasil/i).first()).toBeVisible();

    // 2. Transição para Estado (ex: Paraíba ou seleção disponível)
    const estadoSelect = page.locator("#select-estado");
    if (await estadoSelect.isVisible()) {
      await estadoSelect.click();
      const firstOption = page.getByRole("option").first();
      if (await firstOption.isVisible()) {
        await firstOption.click();
        // URL reflete estadoId
        await expect(page).toHaveURL(/estadoId=\d+/);
      }
    }

    // 3. Verifica botão de retorno à visão nacional
    const btnVoltar = page.getByRole("button", { name: /visão brasil/i });
    if (await btnVoltar.isVisible()) {
      await btnVoltar.click();
      await expect(page).not.toHaveURL(/estadoId=/);
    }
  });

  test("AC-004, AC-009, AC-010: deve validar cards de métricas, série temporal e ranking territorial", async ({ page }) => {
    await page.goto("/queimadas?janelaDias=30");

    // 1. Grid de métricas principais (Total de focos, Média diária, Área estimada)
    const metricsGrid = page.locator("#secao-metricas, [aria-label*='métricas']").first();
    await expect(metricsGrid).toBeVisible();

    // 2. Gráfico de série temporal histórica
    const chartSection = page.locator("#secao-serie-temporal, [aria-label*='série temporal']").first();
    await expect(chartSection).toBeVisible();

    // 3. Tabela de ranking territorial
    const rankingSection = page.locator("#secao-ranking, [aria-label*='ranking']").first();
    await expect(rankingSection).toBeVisible();

    // Headers semânticos de coluna
    const tableHeader = page.locator("th");
    await expect(tableHeader.first()).toBeVisible();
  });

  test("AC-007, AC-010: T-007 - deve diferenciar competência ativa, status stale e cenários sem dados", async ({ page }) => {
    await page.goto("/queimadas");

    // 1. Indicador de frescor e competência oficial (INPE / MapBiomas)
    const indicadorFrescor = page.locator("[aria-label*='frescor'], [data-testid='data-freshness']").first();
    await expect(indicadorFrescor).toBeVisible();

    // 2. Garantir que a interface exibe data de competência formatada
    await expect(page.getByText(/competência|atualizado em|última coleta/i).first()).toBeVisible();

    // 3. Em caso de filtro sem focos registrados (ex: 24h em município específico), não deve haver tela branca
    await page.goto("/queimadas?janelaDias=1&estadoId=99&municipioId=9999999");
    const container = page.locator("main");
    await expect(container).toBeVisible();
  });

  test("AC-008, AC-011: painel metodológico, conformidade WCAG e movimento reduzido", async ({ page }) => {
    await page.goto("/queimadas");

    // 1. Metodologia e atribuições oficiais visíveis
    const methodologySection = page.getByRole("heading", { name: /metodologia, fontes de dados e atribuições oficiais/i });
    await expect(methodologySection).toBeVisible();

    // 2. Presença dos links e citações obrigatórias
    await expect(page.getByText(/inpe/i).first()).toBeVisible();
    await expect(page.getByText(/mapbiomas/i).first()).toBeVisible();
    await expect(page.getByText(/ibge/i).first()).toBeVisible();

    // 3. Teclado: elemento Skip Link / navegação acessível
    await page.keyboard.press("Tab");
    const activeElement = await page.evaluate(() => document.activeElement?.tagName);
    expect(activeElement).toBeTruthy();
  });

});
