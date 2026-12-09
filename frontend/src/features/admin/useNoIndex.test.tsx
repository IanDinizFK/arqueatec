import { render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { useNoIndex } from "./useNoIndex";

function Pagina() {
  useNoIndex();
  return null;
}

function metasRobots(): HTMLMetaElement[] {
  return Array.from(document.head.querySelectorAll<HTMLMetaElement>('meta[name="robots"]'));
}

describe("useNoIndex", () => {
  afterEach(() => {
    metasRobots().forEach((meta) => meta.remove());
  });

  it("insere a meta noindex,nofollow e a remove ao desmontar quando não havia meta", () => {
    const { unmount } = render(<Pagina />);

    expect(metasRobots()).toHaveLength(1);
    expect(metasRobots()[0]).toHaveAttribute("content", "noindex,nofollow");

    unmount();

    expect(metasRobots()).toHaveLength(0);
  });

  it("sobrescreve a meta existente e restaura o conteúdo anterior ao desmontar", () => {
    const meta = document.createElement("meta");
    meta.name = "robots";
    meta.content = "index, follow";
    document.head.appendChild(meta);

    const { unmount } = render(<Pagina />);

    expect(metasRobots()).toHaveLength(1);
    expect(meta).toHaveAttribute("content", "noindex,nofollow");

    unmount();

    expect(metasRobots()).toHaveLength(1);
    expect(meta).toHaveAttribute("content", "index, follow");
  });
});
