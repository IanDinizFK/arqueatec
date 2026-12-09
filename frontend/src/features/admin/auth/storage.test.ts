import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { __resetSessaoParaTestes, getAccessToken, login, logout, refreshSession } from "./session";

const TOKEN_LOGIN = "tok-login-9f1c2a7e-segredo";
const TOKEN_RENOVADO = "tok-renovado-4b8d0e13-segredo";
const USUARIO = { publicId: "11111111-1111-4111-8111-111111111111", roles: ["ADMIN"] };

function resposta(corpo: unknown): Response {
  return {
    ok: true,
    status: 200,
    headers: new Headers({ "content-type": "application/json" }),
    json: async () => corpo,
  } as unknown as Response;
}

function sessao(accessToken: string) {
  return {
    accessToken,
    accessTokenExpiresAt: new Date(Date.now() + 15 * 60_000).toISOString(),
    usuario: USUARIO,
  };
}

function conteudo(storage: Storage): string {
  return JSON.stringify(Object.fromEntries(Object.keys(storage).map((chave) => [chave, storage.getItem(chave)])));
}

/** AC-025-006: access token só em memória; refresh token só em cookie HttpOnly (invisível a JS). */
describe("ausência de tokens em storage", () => {
  const fetchOriginal = globalThis.fetch;
  const locksDescriptor = Object.getOwnPropertyDescriptor(navigator, "locks");

  beforeEach(() => {
    __resetSessaoParaTestes();
    window.localStorage.clear();
    window.sessionStorage.clear();
    Object.defineProperty(navigator, "locks", { value: undefined, configurable: true });
    globalThis.fetch = vi.fn();
  });

  afterEach(() => {
    __resetSessaoParaTestes();
    globalThis.fetch = fetchOriginal;
    if (locksDescriptor) {
      Object.defineProperty(navigator, "locks", locksDescriptor);
    } else {
      Reflect.deleteProperty(navigator, "locks");
    }
    vi.restoreAllMocks();
  });

  it("login, renovação e logout não gravam token em localStorage, sessionStorage, cookies ou IndexedDB", async () => {
    const gravacoes: string[] = [];
    const setItem = vi.spyOn(Storage.prototype, "setItem").mockImplementation((chave, valor) => {
      gravacoes.push(`${chave}=${valor}`);
    });
    const abrirIndexedDb = typeof indexedDB === "undefined" ? null : vi.spyOn(indexedDB, "open");

    vi.mocked(globalThis.fetch)
      .mockResolvedValueOnce(resposta(sessao(TOKEN_LOGIN)))
      .mockResolvedValueOnce(resposta(sessao(TOKEN_RENOVADO)))
      .mockResolvedValueOnce({ ok: true, status: 204, headers: new Headers() } as unknown as Response);

    await login("ana@example.com", "segredo");
    expect(getAccessToken()).toBe(TOKEN_LOGIN);
    expect(conteudo(window.localStorage)).not.toContain("tok-");
    expect(conteudo(window.sessionStorage)).not.toContain("tok-");

    await refreshSession();
    expect(getAccessToken()).toBe(TOKEN_RENOVADO);
    expect(conteudo(window.localStorage)).not.toContain("tok-");
    expect(conteudo(window.sessionStorage)).not.toContain("tok-");

    await logout();
    expect(getAccessToken()).toBeNull();

    expect(gravacoes.filter((g) => g.includes("tok-") || g.includes("segredo"))).toEqual([]);
    expect(window.localStorage).toHaveLength(0);
    expect(window.sessionStorage).toHaveLength(0);
    expect(document.cookie).not.toContain("tok-");
    expect(setItem).not.toHaveBeenCalledWith(expect.any(String), expect.stringContaining("tok-"));
    expect(abrirIndexedDb?.mock.calls ?? []).toHaveLength(0);
  });

  it("o e-mail e a senha do login também não são persistidos", async () => {
    vi.mocked(globalThis.fetch).mockResolvedValueOnce(resposta(sessao(TOKEN_LOGIN)));

    await login("ana@example.com", "senha-super-secreta");

    const tudo = conteudo(window.localStorage) + conteudo(window.sessionStorage) + document.cookie;
    expect(tudo).not.toContain("ana@example.com");
    expect(tudo).not.toContain("senha-super-secreta");
  });
});
