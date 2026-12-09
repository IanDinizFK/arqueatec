import { useState } from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiClientError } from "../../../../lib/api";
import { resolverUrlImagem } from "../../../noticias/noticia-view";
import type { ImagemEnviadaDto } from "../api";
import { CapaEditavel } from "./CapaEditavel";
import type { CapaEditor } from "./editorReducer";

const enviarImagemMock = vi.fn<(arquivo: File, signal?: AbortSignal) => Promise<ImagemEnviadaDto>>();

vi.mock("../api", async (importOriginal) => {
  const original = await importOriginal<typeof import("../api")>();
  return { ...original, enviarImagem: (arquivo: File, signal?: AbortSignal) => enviarImagemMock(arquivo, signal) };
});

const IMAGEM: ImagemEnviadaDto = {
  publicId: "11111111-1111-4111-8111-111111111111",
  url: "/api/v1/public/imagens/11111111-1111-4111-8111-111111111111",
  contentType: "image/png",
  sizeBytes: 10,
  width: 100,
  height: 80,
};

function erroApi(status: number): ApiClientError {
  return new ApiClientError(status, "ERRO", "erro");
}

function Controlada({ inicial = null, exigirAlt = true, erroAlt }: { inicial?: CapaEditor | null; exigirAlt?: boolean; erroAlt?: string }) {
  const [capa, setCapa] = useState<CapaEditor | null>(inicial);
  return (
    <CapaEditavel
      capa={capa}
      onDefinir={setCapa}
      onAltChange={(alt) => setCapa((atual) => (atual ? { ...atual, alt } : atual))}
      exigirAlt={exigirAlt}
      erroAlt={erroAlt}
    />
  );
}

const arquivoPng = () => new File(["x"], "capa.png", { type: "image/png" });

describe("CapaEditavel", () => {
  beforeEach(() => {
    enviarImagemMock.mockReset();
  });

  it("sem capa: mostra o botão de escolher, a dica de arrastar e nenhum campo de descrição", () => {
    render(<Controlada />);

    expect(screen.getByRole("button", { name: "Escolher imagem de capa" })).toBeEnabled();
    expect(screen.getByText(/arraste um arquivo JPEG, PNG ou WebP/)).toBeInTheDocument();
    expect(screen.queryByLabelText(/Descrição da imagem de capa/)).not.toBeInTheDocument();
    expect(screen.getByTestId("entrada-capa")).toHaveAttribute("accept", "image/jpeg,image/png,image/webp");
  });

  it("envia o arquivo escolhido, mostra a capa real e leva o foco para a descrição", async () => {
    enviarImagemMock.mockResolvedValue(IMAGEM);
    const user = userEvent.setup();
    render(<Controlada />);

    await user.upload(screen.getByTestId("entrada-capa"), arquivoPng());

    const alt = await screen.findByLabelText(/Descrição da imagem de capa/);
    await waitFor(() => expect(alt).toHaveFocus());
    expect(alt).toBeRequired();
    expect(alt).toHaveValue("");
    expect(document.querySelector("img")).toHaveAttribute("src", resolverUrlImagem(IMAGEM.url));
    expect(enviarImagemMock).toHaveBeenCalledTimes(1);
  });

  it("enquanto envia, marca a área como ocupada e anuncia o progresso", async () => {
    let concluir: (imagem: ImagemEnviadaDto) => void = () => undefined;
    enviarImagemMock.mockReturnValue(new Promise((resolver) => (concluir = resolver)));
    const user = userEvent.setup();
    render(<Controlada />);

    await user.upload(screen.getByTestId("entrada-capa"), arquivoPng());

    expect(await screen.findByRole("progressbar", { name: "Enviando imagem de capa" })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Enviando imagem de capa…");
    expect(screen.getByRole("button", { name: "Escolher imagem de capa" })).toBeDisabled();

    concluir(IMAGEM);
    await screen.findByLabelText(/Descrição da imagem de capa/);
    expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
  });

  it.each([
    [413, /grande demais/],
    [400, /Use uma imagem JPEG, PNG ou WebP/],
    [500, /Verifique a conexão/],
  ])("erro %i vira mensagem clara em português perto da capa", async (status, texto) => {
    enviarImagemMock.mockRejectedValue(erroApi(status));
    const user = userEvent.setup();
    render(<Controlada />);

    await user.upload(screen.getByTestId("entrada-capa"), arquivoPng());

    expect(await screen.findByRole("alert")).toHaveTextContent(texto);
    expect(screen.getByRole("button", { name: "Escolher imagem de capa" })).toBeEnabled();
  });

  it("recusa no navegador um arquivo que não é JPEG, PNG ou WebP, sem chamar o servidor", async () => {
    const { container } = render(<Controlada />);
    const entrada = container.querySelector<HTMLInputElement>("input[type=file]");
    if (!entrada) throw new Error("entrada de arquivo ausente");

    fireEvent.change(entrada, { target: { files: [new File(["x"], "doc.pdf", { type: "application/pdf" })] } });

    expect(await screen.findByRole("alert")).toHaveTextContent("Use JPEG, PNG ou WebP");
    expect(enviarImagemMock).not.toHaveBeenCalled();
  });

  it("aceita um arquivo solto sobre a área (arrastar e soltar)", async () => {
    enviarImagemMock.mockResolvedValue(IMAGEM);
    render(<Controlada />);
    const area = screen.getByRole("button", { name: "Escolher imagem de capa" }).parentElement?.parentElement;
    if (!area) throw new Error("área da capa ausente");

    fireEvent.drop(area, { dataTransfer: { files: [arquivoPng()], types: ["Files"] } });

    expect(await screen.findByLabelText(/Descrição da imagem de capa/)).toBeInTheDocument();
    expect(enviarImagemMock).toHaveBeenCalledTimes(1);
  });

  it("com capa: mostra a imagem com a descrição como texto alternativo e os botões Trocar e Remover", () => {
    render(<Controlada inicial={{ imagemPublicId: IMAGEM.publicId, url: IMAGEM.url, alt: "Brigada em campo" }} />);

    expect(screen.getByRole("img", { name: "Brigada em campo" })).toHaveAttribute("src", resolverUrlImagem(IMAGEM.url));
    expect(screen.getByRole("button", { name: "Trocar imagem de capa" })).toHaveTextContent("Trocar");
    expect(screen.getByRole("button", { name: "Remover imagem de capa" })).toHaveTextContent("Remover");
  });

  it("digitar a descrição chama onAltChange e respeita o limite de 300 caracteres", async () => {
    const user = userEvent.setup();
    render(<Controlada inicial={{ imagemPublicId: IMAGEM.publicId, url: IMAGEM.url, alt: "" }} />);

    const alt = screen.getByLabelText(/Descrição da imagem de capa/);
    expect(alt).toHaveAttribute("maxlength", "300");
    await user.type(alt, "Foto");

    expect(alt).toHaveValue("Foto");
    expect(screen.getByText(/4\/300/)).toBeInTheDocument();
  });

  it("descrição vazia ao publicar mostra o erro junto ao campo, ligado por aria-describedby", () => {
    render(<Controlada inicial={{ imagemPublicId: IMAGEM.publicId, url: IMAGEM.url, alt: "" }} />);

    const alt = screen.getByLabelText(/Descrição da imagem de capa/);
    expect(alt).toBeInvalid();
    expect(alt).toHaveAccessibleDescription("Descreva a imagem de capa para quem usa leitor de tela.");
  });

  it("erro do servidor tem prioridade sobre a mensagem local", () => {
    render(<Controlada inicial={{ imagemPublicId: IMAGEM.publicId, url: IMAGEM.url, alt: "x" }} erroAlt="Texto alternativo inválido." />);

    expect(screen.getByLabelText(/Descrição da imagem de capa/)).toHaveAccessibleDescription("Texto alternativo inválido.");
  });

  it("fora do modo publicar, a descrição não é obrigatória", () => {
    render(<Controlada inicial={{ imagemPublicId: IMAGEM.publicId, url: IMAGEM.url, alt: "" }} exigirAlt={false} />);

    expect(screen.getByLabelText("Descrição da imagem de capa")).not.toBeRequired();
    expect(screen.getByLabelText("Descrição da imagem de capa")).toBeValid();
  });

  it("Remover limpa a capa e devolve o foco ao botão de escolher", async () => {
    const user = userEvent.setup();
    render(<Controlada inicial={{ imagemPublicId: IMAGEM.publicId, url: IMAGEM.url, alt: "Foto" }} />);

    await user.click(screen.getByRole("button", { name: "Remover imagem de capa" }));

    const escolher = await screen.findByRole("button", { name: "Escolher imagem de capa" });
    await waitFor(() => expect(escolher).toHaveFocus());
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });

  it("Trocar abre o seletor de arquivos e troca a imagem, zerando a descrição", async () => {
    enviarImagemMock.mockResolvedValue({ ...IMAGEM, publicId: "22222222-2222-4222-8222-222222222222", url: "/api/v1/public/imagens/novo" });
    const user = userEvent.setup();
    render(<Controlada inicial={{ imagemPublicId: IMAGEM.publicId, url: IMAGEM.url, alt: "Antiga" }} />);
    const clique = vi.spyOn(screen.getByTestId("entrada-capa"), "click");

    await user.click(screen.getByRole("button", { name: "Trocar imagem de capa" }));
    expect(clique).toHaveBeenCalled();

    await user.upload(screen.getByTestId("entrada-capa"), arquivoPng());
    await waitFor(() => expect(screen.getByLabelText(/Descrição da imagem de capa/)).toHaveValue(""));
    expect(document.querySelector("img")).toHaveAttribute("src", resolverUrlImagem("/api/v1/public/imagens/novo"));
  });
});
