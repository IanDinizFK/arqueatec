import { hojeIso } from "./formatacao";

/** Nome gerado no front (o CORS não expõe `Content-Disposition`): `contatos-AAAA-MM-DD.csv`. */
export function nomeArquivoCsv(agora: Date = new Date()): string {
  return `contatos-${hojeIso(agora)}.csv`;
}

/** Baixa um blob por link temporário e libera a URL em seguida. */
export function baixarBlob(blob: Blob, nomeArquivo: string): void {
  const url = URL.createObjectURL(blob);
  try {
    const ancora = document.createElement("a");
    ancora.href = url;
    ancora.download = nomeArquivo;
    ancora.rel = "noopener";
    ancora.style.display = "none";
    document.body.appendChild(ancora);
    ancora.click();
    ancora.remove();
  } finally {
    // Revogar no mesmo tick pode cancelar o download no Firefox/Safari.
    setTimeout(() => URL.revokeObjectURL(url), 1_000);
  }
}
