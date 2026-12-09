import type { ReactElement } from "react";
import { render } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { LocalAtual } from "./LocalAtual";

export function criarQueryClientTeste(): QueryClient {
  return new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
}

interface Opcoes {
  readonly rota?: string;
  /** Padrão de rota para montar `ui` (ex.: `/admin/contatos/:protocolo`). */
  readonly caminho?: string;
  readonly queryClient?: QueryClient;
}

/** Renderiza `ui` com React Query e um roteador em memória, expondo o local atual em `data-testid="local-atual"`. */
export function renderComProviders(ui: ReactElement, { rota = "/admin/contatos", caminho = "/admin/contatos", queryClient }: Opcoes = {}) {
  const client = queryClient ?? criarQueryClientTeste();
  const resultado = render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[rota]}>
        <LocalAtual />
        <Routes>
          <Route path={caminho} element={ui} />
          <Route path="*" element={null} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return { ...resultado, queryClient: client };
}
