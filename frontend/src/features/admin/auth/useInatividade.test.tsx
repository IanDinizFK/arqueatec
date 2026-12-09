import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DialogInatividade } from "./DialogInatividade";
import { CANAL_ADMIN } from "./session";
import { useInatividade } from "./useInatividade";

const MIN = 60_000;

interface Canal {
  nome: string;
  onmessage: ((evento: MessageEvent) => void) | null;
  fechado: boolean;
}

const canais: Canal[] = [];
const enviadas: Array<{ canal: string; dados: unknown }> = [];

class BroadcastChannelFalso implements Canal {
  readonly nome: string;
  onmessage: ((evento: MessageEvent) => void) | null = null;
  fechado = false;
  constructor(nome: string) {
    this.nome = nome;
    canais.push(this);
  }
  postMessage(dados: unknown): void {
    enviadas.push({ canal: this.nome, dados });
  }
  close(): void {
    this.fechado = true;
  }
}

function receber(dados: unknown): void {
  act(() => {
    for (const canal of canais) {
      if (!canal.fechado) canal.onmessage?.({ data: dados } as MessageEvent);
    }
  });
}

/** O Dialog do MUI permanece no DOM durante a transição de saída. */
function concluirTransicao(): void {
  act(() => vi.advanceTimersByTime(500));
}

function Teste({ aoExpirar, aoSair = vi.fn() }: { aoExpirar: () => void; aoSair?: () => void }) {
  const { aviso, continuar } = useInatividade({ aoExpirar });
  return <DialogInatividade aberto={aviso} aoContinuar={continuar} aoSair={aoSair} />;
}

describe("useInatividade", () => {
  const canalOriginal = globalThis.BroadcastChannel;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-11T12:00:00Z"));
    canais.length = 0;
    enviadas.length = 0;
    globalThis.BroadcastChannel = BroadcastChannelFalso as unknown as typeof BroadcastChannel;
  });

  afterEach(() => {
    vi.useRealTimers();
    globalThis.BroadcastChannel = canalOriginal;
  });

  it("abre o aviso aos 29 min com foco em Continuar conectado e expira aos 30 min", () => {
    const aoExpirar = vi.fn();
    render(<Teste aoExpirar={aoExpirar} />);

    act(() => vi.advanceTimersByTime(29 * MIN - 1));
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();

    act(() => vi.advanceTimersByTime(2));
    const dialogo = screen.getByRole("alertdialog");
    expect(dialogo).toHaveAccessibleDescription("Sua sessão vai expirar em 1 minuto por inatividade.");
    expect(screen.getByRole("button", { name: "Continuar conectado" })).toHaveFocus();
    expect(aoExpirar).not.toHaveBeenCalled();

    act(() => vi.advanceTimersByTime(MIN));
    expect(aoExpirar).toHaveBeenCalledTimes(1);
    concluirTransicao();
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });

  it("não expira se houver atividade antes do aviso e reinicia a contagem", () => {
    const aoExpirar = vi.fn();
    render(<Teste aoExpirar={aoExpirar} />);

    act(() => vi.advanceTimersByTime(20 * MIN));
    fireEvent.keyDown(window, { key: "a" });
    act(() => vi.advanceTimersByTime(28 * MIN));

    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(aoExpirar).not.toHaveBeenCalled();

    act(() => vi.advanceTimersByTime(MIN));
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
  });

  it.each(["pointerdown", "keydown", "scroll", "touchstart"])(
    "o evento %s conta como atividade",
    (tipo) => {
      render(<Teste aoExpirar={vi.fn()} />);

      act(() => vi.advanceTimersByTime(25 * MIN));
      fireEvent(window, new Event(tipo));
      act(() => vi.advanceTimersByTime(25 * MIN));

      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    },
  );

  it("voltar à aba visível dentro do limite conta como atividade", () => {
    render(<Teste aoExpirar={vi.fn()} />);

    act(() => vi.advanceTimersByTime(25 * MIN));
    Object.defineProperty(document, "visibilityState", { value: "visible", configurable: true });
    fireEvent(document, new Event("visibilitychange"));
    act(() => vi.advanceTimersByTime(25 * MIN));

    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });

  it("voltar à aba depois do limite expira imediatamente", () => {
    const aoExpirar = vi.fn();
    render(<Teste aoExpirar={aoExpirar} />);

    // Simula timers atrasados em aba em segundo plano: relógio avança sem disparar timers.
    vi.setSystemTime(new Date("2026-11-11T13:00:00Z"));
    Object.defineProperty(document, "visibilityState", { value: "visible", configurable: true });
    fireEvent(document, new Event("visibilitychange"));

    expect(aoExpirar).toHaveBeenCalledTimes(1);
  });

  it("Continuar conectado fecha o aviso, reinicia a contagem e avisa as outras abas", () => {
    const aoExpirar = vi.fn();
    render(<Teste aoExpirar={aoExpirar} />);
    act(() => vi.advanceTimersByTime(29 * MIN + 1));

    fireEvent.click(screen.getByRole("button", { name: "Continuar conectado" }));

    concluirTransicao();
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(enviadas).toContainEqual({ canal: CANAL_ADMIN, dados: { tipo: "atividade" } });

    act(() => vi.advanceTimersByTime(2 * MIN));
    expect(aoExpirar).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(27.5 * MIN));
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
  });

  it("movimento do mouse durante o aviso não fecha o aviso", () => {
    render(<Teste aoExpirar={vi.fn()} />);
    act(() => vi.advanceTimersByTime(29 * MIN + 1));

    fireEvent.pointerMove(window);

    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
  });

  it("atividade em outra aba reinicia a contagem local e fecha o aviso", () => {
    const aoExpirar = vi.fn();
    render(<Teste aoExpirar={aoExpirar} />);
    act(() => vi.advanceTimersByTime(29 * MIN + 1));
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();

    receber({ tipo: "atividade" });

    concluirTransicao();
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    act(() => vi.advanceTimersByTime(MIN + 1));
    expect(aoExpirar).not.toHaveBeenCalled();
  });

  it("não reenvia a atividade recebida de outra aba (evita eco entre abas)", () => {
    render(<Teste aoExpirar={vi.fn()} />);

    receber({ tipo: "atividade" });

    expect(enviadas).toHaveLength(0);
  });

  it("atividade local é propagada às outras abas com limitação de frequência", () => {
    render(<Teste aoExpirar={vi.fn()} />);

    act(() => vi.advanceTimersByTime(10_000));
    fireEvent.keyDown(window, { key: "a" });
    fireEvent.keyDown(window, { key: "b" });

    expect(enviadas.filter((e) => (e.dados as { tipo: string }).tipo === "atividade")).toHaveLength(1);
  });

  it("limpa timers, listeners e canal ao desmontar", () => {
    const aoExpirar = vi.fn();
    const { unmount } = render(<Teste aoExpirar={aoExpirar} />);

    unmount();
    act(() => vi.advanceTimersByTime(40 * MIN));

    expect(aoExpirar).not.toHaveBeenCalled();
    expect(canais.every((canal) => canal.fechado)).toBe(true);
  });

  it("o botão Sair do aviso aciona aoSair", () => {
    const aoSair = vi.fn();
    render(<Teste aoExpirar={vi.fn()} aoSair={aoSair} />);
    act(() => vi.advanceTimersByTime(29 * MIN + 1));

    fireEvent.click(screen.getByRole("button", { name: "Sair" }));

    expect(aoSair).toHaveBeenCalledTimes(1);
  });
});
