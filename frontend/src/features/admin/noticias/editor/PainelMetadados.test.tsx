import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { Pendencia } from "../validacao";
import { estadoInicial, type EstadoEditor } from "./editorReducer";
import { PainelMetadados, type PainelMetadadosProps } from "./PainelMetadados";

function estadoCom(parcial: Partial<EstadoEditor["campos"]> = {}, resto: Partial<EstadoEditor> = {}): EstadoEditor {
  const base = estadoInicial();
  return { ...base, ...resto, campos: { ...base.campos, ...parcial } };
}

function montar(props: Partial<PainelMetadadosProps> = {}) {
  const despachar = vi.fn();
  const onFocarCampo = vi.fn();
  const onAlternar = vi.fn();
  render(
    <PainelMetadados
      estado={estadoCom({ slug: "queimada-controlada", tag: "Prevenção" })}
      despachar={despachar}
      pendencias={[]}
      onFocarCampo={onFocarCampo}
      aberto
      onAlternar={onAlternar}
      acoes={<button type="button">Ação de teste</button>}
      {...props}
    />,
  );
  return { despachar, onFocarCampo, onAlternar };
}

describe("PainelMetadados", () => {
  it("abre com o título 'Detalhes da notícia' e os campos rotulados", () => {
    montar();

    expect(screen.getByRole("heading", { level: 2, name: "Detalhes da notícia" })).toBeInTheDocument();
    expect(screen.getByLabelText("Endereço")).toHaveValue("queimada-controlada");
    expect(screen.getByLabelText("Tag")).toHaveValue("Prevenção");
    expect(screen.getByLabelText("Data de publicação")).toHaveAttribute("type", "datetime-local");
    expect(screen.getByLabelText("Link do botão no fim da notícia")).toHaveValue("");
  });

  it("mostra o prefixo do endereço público junto ao slug atual", () => {
    montar();

    expect(screen.getByText(/arqueatec\.com\.br\/noticias\//)).toHaveTextContent("Endereço completo: arqueatec.com.br/noticias/queimada-controlada");
    expect(screen.getByLabelText("Endereço")).toHaveAccessibleDescription(/arqueatec\.com\.br\/noticias\/queimada-controlada/);
  });

  it("usa os ids que os links de pendência esperam (noticia-<campo>)", () => {
    montar();

    expect(screen.getByLabelText("Endereço")).toHaveAttribute("id", "noticia-slug");
    expect(screen.getByLabelText("Tag")).toHaveAttribute("id", "noticia-tag");
    expect(screen.getByLabelText("Data de publicação")).toHaveAttribute("id", "noticia-dataPublicacao");
    expect(screen.getByLabelText("Link do botão no fim da notícia")).toHaveAttribute("id", "noticia-destino");
  });

  it("limita os campos exatamente aos limites do backend", () => {
    montar();

    expect(screen.getByLabelText("Endereço")).toHaveAttribute("maxlength", "180");
    expect(screen.getByLabelText("Tag")).toHaveAttribute("maxlength", "80");
    expect(screen.getByLabelText("Link do botão no fim da notícia")).toHaveAttribute("maxlength", "500");
  });

  it("editar o endereço despacha alterarSlug em minúsculas e com hífens no lugar de espaços", async () => {
    const user = userEvent.setup();
    const { despachar } = montar({ estado: estadoCom({ slug: "" }) });

    await user.type(screen.getByLabelText("Endereço"), "A B");

    expect(despachar).toHaveBeenLastCalledWith({ tipo: "alterarSlug", valor: "b" });
    expect(despachar).toHaveBeenCalledWith({ tipo: "alterarSlug", valor: "a" });
  });

  it("explica que o endereço é sugerido pelo título enquanto for rascunho sem edição manual", () => {
    montar({ estado: estadoCom({ slug: "titulo", slugManual: false }) });

    expect(screen.getByLabelText("Endereço")).toHaveAccessibleDescription(/Sugerido a partir do título/);
  });

  it("erro de slug do servidor (409) aparece no campo e na descrição", () => {
    montar({
      estado: estadoCom({ slug: "repetido", slugManual: true }, { errosCampo: { slug: "Já existe uma notícia com este endereço." } }),
    });

    const campo = screen.getByLabelText("Endereço");
    expect(campo).toBeInvalid();
    expect(campo).toHaveAccessibleDescription(/Já existe uma notícia com este endereço\./);
  });

  it("formato inválido de destino aparece no campo; campo vazio obrigatório não é marcado antes da hora", () => {
    montar({
      estado: estadoCom({ destino: "javascript:x", tag: "" }),
      pendencias: [
        { campo: "destino", mensagem: "O destino deve ser uma página do site (/...) ou um endereço https://." },
        { campo: "tag", mensagem: "Informe a tag." },
      ],
    });

    expect(screen.getByLabelText("Link do botão no fim da notícia")).toBeInvalid();
    expect(screen.getByLabelText("Tag")).toBeValid();
  });

  it("data em branco explica que será definida ao publicar; ao escolher, despacha ISO", async () => {
    const user = userEvent.setup();
    const { despachar } = montar();
    expect(screen.getByLabelText("Data de publicação")).toHaveAccessibleDescription("Em branco: a data é definida ao publicar.");

    const campo = screen.getByLabelText("Data de publicação");
    await user.type(campo, "2026-01-05T09:07");

    const iso = new Date(2026, 0, 5, 9, 7).toISOString();
    expect(despachar).toHaveBeenLastCalledWith({ tipo: "alterarData", valor: iso });
  });

  it("data preenchida aparece no formato local e pode ser limpa", async () => {
    const user = userEvent.setup();
    const { despachar } = montar({ estado: estadoCom({ dataPublicacao: new Date(2026, 0, 5, 9, 7).toISOString() }) });

    expect(screen.getByLabelText("Data de publicação")).toHaveValue("2026-01-05T09:07");
    await user.click(screen.getByRole("button", { name: "Limpar data" }));

    expect(despachar).toHaveBeenCalledWith({ tipo: "alterarData", valor: null });
  });

  it("mostra o estado: Publicada em laranja (selo) e a descrição do que isso significa", () => {
    montar({ estado: estadoCom({}, { estadoEditorial: "PUBLICADO" }) });

    expect(screen.getByText("Publicada")).toHaveAttribute("data-estado", "PUBLICADO");
    expect(screen.getByText("Está no ar, visível a quem visita o site.")).toBeInTheDocument();
  });

  it("lista pendências com a contagem no título e cada uma leva o foco ao campo", async () => {
    const user = userEvent.setup();
    const pendencias: Pendencia[] = [
      { campo: "titulo", mensagem: "Informe o título." },
      { campo: "conteudo.content[1].attrs.alt", mensagem: "Descreva esta imagem do corpo para quem usa leitor de tela." },
    ];
    const { onFocarCampo } = montar({ pendencias });

    expect(screen.getByRole("heading", { level: 3, name: "Pendências (2)" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Informe o título." }));
    expect(onFocarCampo).toHaveBeenCalledWith("titulo");
    await user.click(screen.getByRole("button", { name: /Descreva esta imagem do corpo/ }));
    expect(onFocarCampo).toHaveBeenLastCalledWith("conteudo.content[1].attrs.alt");
  });

  it("sem pendências, diz que a notícia está pronta para publicar", () => {
    montar();

    expect(screen.getByRole("heading", { name: "Pendências (0)" })).toBeInTheDocument();
    expect(screen.getByText("Nenhuma pendência. A notícia está pronta para publicar.")).toBeInTheDocument();
  });

  it("renderiza as ações recebidas dentro do painel", () => {
    montar();

    expect(screen.getByRole("button", { name: "Ação de teste" })).toBeInTheDocument();
  });

  it("o botão de fechar chama onAlternar e tem rótulo acessível", async () => {
    const user = userEvent.setup();
    const { onAlternar } = montar();

    await user.click(screen.getByRole("button", { name: "Fechar detalhes da notícia" }));

    expect(onAlternar).toHaveBeenCalledTimes(1);
  });

  it("recolhido (aberto=false) o conteúdo não fica acessível", () => {
    montar({ aberto: false });

    expect(screen.queryByRole("heading", { name: "Detalhes da notícia" })).not.toBeInTheDocument();
  });

  it("abaixo de 1200 px abre como diálogo; o painel é nomeado pelo título", () => {
    montar();

    const painel = screen.getByRole("dialog", { name: "Detalhes da notícia" });
    expect(within(painel).getByLabelText("Tag")).toBeInTheDocument();
  });
});
