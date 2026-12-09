import { test, expect, type Page } from "@playwright/test";
import { ADMIN_EMAIL, ADMIN_SENHA, login, mockAdminApi, type ApiFake } from "./fixtures/admin";

/** Tudo que o navegador guarda localmente (storage + IndexedDB + cookies visíveis ao JS). */
async function instantaneoDeArmazenamento(page: Page): Promise<string> {
  return page.evaluate(async () => {
    const copia = (s: Storage) => Object.fromEntries(Array.from({ length: s.length }, (_, i) => [s.key(i) as string, s.getItem(s.key(i) as string)]));
    const bancos = typeof indexedDB.databases === "function" ? await indexedDB.databases() : [];
    return JSON.stringify({ local: copia(localStorage), session: copia(sessionStorage), bancos, cookie: document.cookie });
  });
}

async function semTokens(page: Page, api: ApiFake) {
  const bruto = await instantaneoDeArmazenamento(page);
  expect(bruto).not.toMatch(/accessToken|refreshToken|Bearer/i);
  if (api.tokenAtual) expect(bruto).not.toContain(api.tokenAtual);
}

const NAO_RENDERIZOU = "o painel não pode renderizar sem sessão";

test.describe("Acesso ao painel administrativo (Spec 025)", () => {
  let api: ApiFake;

  test.beforeEach(async ({ page }) => {
    api = await mockAdminApi(page);
  });

  test("AC-025-001: rota protegida sem sessão redireciona ao login com destino", async ({ page }) => {
    await page.goto("/admin/noticias");

    await expect(page).toHaveURL(/\/admin\/login\?destino=%2Fadmin%2Fnoticias$/);
    await expect(page.getByRole("heading", { level: 1, name: "Entrar no painel" })).toBeVisible();
    // Nada administrativo foi buscado antes da sessão (AC-025-001).
    expect(api.requisicoes.filter((r) => r.path.startsWith("/admin/")), NAO_RENDERIZOU).toHaveLength(0);
    await expect(page.getByRole("navigation", { name: "Menu do painel" })).toHaveCount(0);
  });

  test("AC-025-002: senha incorreta mostra erro genérico sem revelar qual campo falhou", async ({ page }) => {
    await page.goto("/admin/login");
    await page.locator("#login-email").fill(ADMIN_EMAIL);
    await page.locator("#login-senha").fill("senha-errada");
    await page.getByRole("button", { name: "Entrar" }).click();

    const alerta = page.getByRole("alert");
    await expect(alerta).toHaveText("E-mail ou senha incorretos.");
    await expect(page).toHaveURL(/\/admin\/login/);
    // O campo de senha é limpo e recebe o foco para nova tentativa.
    await expect(page.locator("#login-senha")).toHaveValue("");
    await expect(page.locator("#login-senha")).toBeFocused();
    await expect(page.locator("#login-email")).toHaveValue(ADMIN_EMAIL);
    await semTokens(page, api);
  });

  test("AC-025-002/003/005: login leva ao destino, reload mantém a sessão e o refresh envia o cabeçalho CSRF", async ({ page }) => {
    await page.goto("/admin/noticias");
    await expect(page).toHaveURL(/destino=%2Fadmin%2Fnoticias/);

    await page.locator("#login-email").fill(ADMIN_EMAIL);
    await page.locator("#login-senha").fill(ADMIN_SENHA);
    await page.getByRole("button", { name: "Entrar" }).click();

    await expect(page).toHaveURL(/\/admin\/noticias$/);
    await expect(page.getByRole("heading", { level: 1, name: "Notícias" })).toBeVisible();

    // O login também exige o cabeçalho CSRF em /auth/*.
    const loginReq = api.requisicoesDe("POST", "/auth/login")[0];
    expect(loginReq?.headers["x-arqueatec-csrf"]).toBe("1");
    await semTokens(page, api);

    const refreshesAntes = api.contagem("POST", "/auth/refresh");
    await page.reload();

    // Mantém a sessão: continua em /admin/noticias, sem voltar ao login.
    await expect(page.getByRole("heading", { level: 1, name: "Notícias" })).toBeVisible();
    await expect(page).toHaveURL(/\/admin\/noticias$/);
    const refreshes = api.requisicoesDe("POST", "/auth/refresh");
    expect(refreshes.length).toBeGreaterThan(refreshesAntes);
    for (const r of refreshes) expect(r.headers["x-arqueatec-csrf"]).toBe("1");
    await semTokens(page, api);

    // Chamadas administrativas levaram o Bearer em memória (nunca em storage).
    const adm = api.requisicoesDe("GET", "/admin/noticias").at(-1);
    expect(adm?.headers["authorization"]).toBe(`Bearer ${api.tokenAtual}`);
  });

  test("AC-025-004: Tab alcança o atalho de pular e depois os itens do menu; atalho foca o conteúdo", async ({ page }) => {
    await login(page, "/admin");
    await page.reload();
    await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());

    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Ir para o conteúdo" })).toBeFocused();

    const nav = page.getByRole("navigation", { name: "Menu do painel" });
    for (const nome of [/^Início$/, /^Notícias$/, /^Contatos/]) {
      await page.keyboard.press("Tab");
      await expect(nav.getByRole("link", { name: nome })).toBeFocused();
    }
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: "Sair" })).toBeFocused();

    // Volta ao atalho e ativa com Enter: o foco vai para a região principal.
    for (let i = 0; i < 4; i += 1) await page.keyboard.press("Shift+Tab");
    await expect(page.getByRole("link", { name: "Ir para o conteúdo" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.locator("#admin-main")).toBeFocused();
  });

  test("AC-025-005: logout volta ao login e protege o painel novamente", async ({ page }) => {
    await login(page, "/admin/noticias");
    await page.getByRole("button", { name: "Sair" }).click();

    await expect(page).toHaveURL(/\/admin\/login/);
    const sair = api.requisicoesDe("POST", "/auth/logout");
    expect(sair).toHaveLength(1);
    expect(sair[0].headers["x-arqueatec-csrf"]).toBe("1");
    expect(api.cookieRefresh).toBe(false);

    await page.goto("/admin/noticias");
    await expect(page).toHaveURL(/\/admin\/login\?destino=%2Fadmin%2Fnoticias/);
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/admin\/login/);
    await semTokens(page, api);
  });

  test("AC-025-010: páginas do painel são noindex, o site público não é afetado", async ({ page }) => {
    const robots = () => page.locator('meta[name="robots"]').getAttribute("content");

    await page.goto("/admin/login");
    await expect(page.getByRole("heading", { level: 1, name: "Entrar no painel" })).toBeVisible();
    expect(await robots()).toContain("noindex");

    await login(page, "/admin/noticias");
    await expect(page.getByRole("heading", { level: 1, name: "Notícias" })).toBeVisible();
    expect(await robots()).toContain("noindex");

    await page.goto("/admin/contatos");
    await expect(page.getByRole("heading", { level: 1, name: "Contatos" })).toBeVisible();
    expect(await robots()).toContain("noindex");

    await page.goto("/quem-somos");
    await expect(page.locator("h1").first()).toBeVisible();
    const publico = await page.locator('meta[name="robots"]').getAttribute("content");
    expect(publico ?? "").not.toContain("noindex");
  });

  test("AC-025-006: nenhum token em localStorage, sessionStorage ou IndexedDB em todo o ciclo", async ({ page }) => {
    await page.goto("/admin/login");
    await semTokens(page, api);

    await login(page, "/admin/noticias");
    await expect(page.getByRole("heading", { level: 1, name: "Notícias" })).toBeVisible();
    expect(api.tokenAtual).not.toBeNull();
    await semTokens(page, api);

    await page.reload();
    await expect(page.getByRole("heading", { level: 1, name: "Notícias" })).toBeVisible();
    await semTokens(page, api);

    const ultimoToken = api.tokenAtual as string;
    await page.getByRole("button", { name: "Sair" }).click();
    await expect(page).toHaveURL(/\/admin\/login/);
    const bruto = await instantaneoDeArmazenamento(page);
    expect(bruto).not.toContain(ultimoToken);
    expect(bruto).not.toMatch(/accessToken|refreshToken|Bearer/i);
  });

  test("AC-025-009: login em viewport de celular cabe sem rolagem horizontal", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto("/admin/login");
    await expect(page.getByRole("button", { name: "Entrar" })).toBeVisible();
    const cabe = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
    expect(cabe).toBe(true);

    await login(page, "/admin");
    await expect(page.getByRole("button", { name: "Abrir menu" })).toBeVisible();
    const cabeShell = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
    expect(cabeShell).toBe(true);
  });
});
