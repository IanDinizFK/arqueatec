import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { AdminNoticiaDto } from "../api";
import { DialogConflito } from "./DialogConflito";
import { diferencas } from "./diferencas";
import { camposDaNoticia } from "./editorReducer";

const servidor: AdminNoticiaDto = {
  publicId: "p1",
  slug: "safra",
  tag: "Campo",
  titulo: "Título do colega",
  resumo: "Resumo",
  conteudo: "Texto igual",
  dataPublicacao: null,
  imagemPublicId: null,
  imagemUrl: null,
  imagemAlt: null,
  destino: null,
  estado: "RASCUNHO",
  ordem: 0,
  versao: 3,
  formatoConteudo: "TEXTO",
  imagensConteudo: [],
};

describe("DialogConflito", () => {
  const local = { ...camposDaNoticia(servidor), titulo: "Meu título" };

  it("lista só os campos que divergem", () => {
    expect(diferencas(local, servidor)).toEqual([{ rotulo: "Título", local: "Meu título", servidor: "Título do colega" }]);
  });

  it("oferece as duas escolhas e foca em manter o texto local", async () => {
    const manter = vi.fn();
    const usar = vi.fn();
    render(<DialogConflito aberto local={local} servidor={servidor} onManterMeuTexto={manter} onUsarVersaoServidor={usar} />);

    expect(screen.getByRole("dialog", { name: /Outra pessoa salvou/ })).toBeInTheDocument();
    expect(screen.getByRole("table", { name: "Diferenças entre as versões" })).toHaveTextContent("Meu título");
    expect(screen.getByRole("button", { name: "Manter meu texto" })).toHaveFocus();

    await userEvent.click(screen.getByRole("button", { name: "Usar a versão salva" }));
    expect(usar).toHaveBeenCalledTimes(1);
  });

  it("fechar com Esc mantém o texto local", async () => {
    const manter = vi.fn();
    render(<DialogConflito aberto local={local} servidor={servidor} onManterMeuTexto={manter} onUsarVersaoServidor={vi.fn()} />);

    await userEvent.keyboard("{Escape}");

    expect(manter).toHaveBeenCalled();
  });
});
