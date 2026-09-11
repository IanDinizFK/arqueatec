import { renderHook } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { useTypewriter } from "./useTypewriter";

describe("useTypewriter hook", () => {
  it("em ambiente de teste deve entregar o texto completo imediatamente para evitar testes lentos", () => {
    const { result } = renderHook(() => useTypewriter("CIÊNCIA", { startDelay: 500, speed: 50 }));

    expect(result.current.displayedText).toBe("CIÊNCIA");
    expect(result.current.isComplete).toBe(true);
    expect(result.current.isTyping).toBe(false);
  });
});
