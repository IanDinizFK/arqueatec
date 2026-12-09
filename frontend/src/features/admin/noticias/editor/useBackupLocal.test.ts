import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { estadoInicial } from "./editorReducer";
import {
  apagarBackup,
  chaveBackup,
  gravarBackup,
  lerBackup,
  limparBackupsExpirados,
  TTL_BACKUP_MS,
  useBackupLocal,
} from "./useBackupLocal";

const campos = estadoInicial().campos;

describe("backup local do editor", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("grava, lê e apaga por notícia", () => {
    expect(gravarBackup("abc", 3, { ...campos, titulo: "Rascunho" }, 1000)).toBe(true);
    expect(lerBackup("abc", 2000)?.campos.titulo).toBe("Rascunho");
    expect(lerBackup("abc", 2000)?.versaoOrigem).toBe(3);
    expect(lerBackup("outra")).toBeNull();
    apagarBackup("abc");
    expect(localStorage.getItem(chaveBackup("abc"))).toBeNull();
  });

  it("descarta cópias com mais de 7 dias", () => {
    gravarBackup(null, null, campos, 0);
    expect(lerBackup(null, TTL_BACKUP_MS + 1)).toBeNull();
    expect(localStorage.getItem(chaveBackup(null))).toBeNull();
  });

  it("limpa somente backups expirados ou corrompidos", () => {
    gravarBackup("velho", 1, campos, 0);
    gravarBackup("novo", 1, campos, TTL_BACKUP_MS);
    localStorage.setItem(chaveBackup("quebrado"), "{");
    localStorage.setItem("arqueatec-color-scheme", "dark");

    limparBackupsExpirados(TTL_BACKUP_MS + 10);

    expect(localStorage.getItem(chaveBackup("velho"))).toBeNull();
    expect(localStorage.getItem(chaveBackup("quebrado"))).toBeNull();
    expect(localStorage.getItem(chaveBackup("novo"))).not.toBeNull();
    expect(localStorage.getItem("arqueatec-color-scheme")).toBe("dark");
  });

  it("não quebra quando o storage está indisponível", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("QuotaExceeded");
    });
    expect(gravarBackup("x", 1, campos)).toBe(false);
  });

  it("grava em até 5 s durante digitação contínua e não grava sem alterações", () => {
    vi.useFakeTimers();
    vi.setSystemTime(10_000);
    const { rerender, result } = renderHook(
      ({ titulo, sujo }) => useBackupLocal("n1", 1, { ...campos, titulo }, sujo),
      { initialProps: { titulo: "", sujo: false } },
    );
    act(() => {
      vi.advanceTimersByTime(10_000);
    });
    expect(lerBackup("n1")).toBeNull();

    for (let i = 1; i <= 12; i += 1) {
      rerender({ titulo: `t${i}`, sujo: true });
      act(() => {
        vi.advanceTimersByTime(500);
      });
    }
    // 6 s de digitação contínua com teclas a cada 500 ms: a cópia já existe.
    expect(lerBackup("n1")?.campos.titulo).toMatch(/^t\d+$/);
    expect(result.current.backupDisponivel).toBe(true);
  });
});
