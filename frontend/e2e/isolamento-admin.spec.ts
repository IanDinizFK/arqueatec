import { expect, test } from "@playwright/test";

test("site público não serve painel ou API administrativa", async ({ request }) => {
  for (const path of ["/admin", "/admin/login", "/admin.html", "/api/v1/admin/noticias", "/api/v1/auth/login"]) {
    expect((await request.get(path)).status(), path).toBe(404);
  }
  expect((await request.post("/api/v1/auth/login", { data: {} })).status()).toBe(404);
});

test("origem administrativa serve a entrada separada", async ({ request }) => {
  const resposta = await request.get("http://localhost:5174/admin/login");
  expect(resposta.status()).toBe(200);
  expect(await resposta.text()).toContain("/src/admin-main.tsx");
});
