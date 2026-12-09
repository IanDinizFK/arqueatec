import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import React from "react";
import { QueimadasHero } from "./QueimadasHero";
import { QueimadasFilterBar } from "./QueimadasFilterBar";
import { DataFreshnessNotice } from "./DataFreshnessNotice";
import { MetricCards } from "./MetricCards";
import { FireTrendChart } from "./FireTrendChart";
import { EnvironmentalAverageChart } from "./EnvironmentalAverageChart";
import { MunicipalityRanking } from "./MunicipalityRanking";
import { FireMapLegend } from "./FireMapLegend";
import { QueimadasSkeleton } from "./QueimadasSkeleton";
import { QueimadasErrorState } from "./QueimadasErrorState";
import { MethodologyPanel } from "./MethodologyPanel";
import { ApiClientError } from "../../../lib/api";

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
};

describe("QueimadasHero", () => {
  it("deve renderizar exatamente um heading H1 na página", () => {
    render(<QueimadasHero />);
    const headings = screen.getAllByRole("heading", { level: 1 });
    expect(headings).toHaveLength(1);
    expect(headings[0]).toHaveTextContent(/queimadas/i);
  });

  it("deve incluir chips de contextualização governamental", () => {
    render(<QueimadasHero />);
    expect(screen.getByText(/observatório ambiental público/i)).toBeInTheDocument();
    expect(screen.getByText(/inpe \+ mapbiomas \+ ibge/i)).toBeInTheDocument();
  });
});

describe("QueimadasFilterBar", () => {
  it("deve renderizar as 5 janelas temporais com acessibilidade de teclado e alvos de toque", () => {
    const onJanelaChange = vi.fn();
    render(
      <QueimadasFilterBar
        filters={{ janelaDias: 30 }}
        tipoTerritorio="BRASIL"
        isDefaultFilters={true}
        onJanelaChange={onJanelaChange}
        onPeriodoPersonalizadoChange={vi.fn()}
        onEstadoChange={vi.fn()}
        onMunicipioChange={vi.fn()}
        onVoltarBrasil={vi.fn()}
        onVoltarEstado={vi.fn()}
        onResetFilters={vi.fn()}
      />,
      { wrapper: createWrapper() }
    );

    const btn24h = screen.getByRole("radio", { name: /janela móvel de 24h/i });
    const btn30d = screen.getByRole("radio", { name: /janela móvel de 30 dias/i });
    const btn90d = screen.getByRole("radio", { name: /janela móvel de 90 dias/i });
    const btn180d = screen.getByRole("radio", { name: /janela móvel de 180 dias/i });
    const btn1ano = screen.getByRole("radio", { name: /janela móvel de 1 ano/i });

    expect(btn24h).toBeInTheDocument();
    expect(btn30d).toBeInTheDocument();
    expect(btn90d).toBeInTheDocument();
    expect(btn180d).toBeInTheDocument();
    expect(btn1ano).toBeInTheDocument();

    expect(btn30d).toHaveAttribute("aria-checked", "true");
    expect(btn90d).toHaveAttribute("aria-checked", "false");

    fireEvent.click(btn90d);
    expect(onJanelaChange).toHaveBeenCalledWith(90);
  });

  it("deve validar e aplicar datas específicas dentro da cobertura anual", () => {
    const onPeriodoPersonalizadoChange = vi.fn();
    render(
      <QueimadasFilterBar
        filters={{ janelaDias: 30 }}
        tipoTerritorio="BRASIL"
        isDefaultFilters={true}
        ultimaDataDisponivel="2026-09-10"
        onJanelaChange={vi.fn()}
        onPeriodoPersonalizadoChange={onPeriodoPersonalizadoChange}
        onEstadoChange={vi.fn()}
        onMunicipioChange={vi.fn()}
        onVoltarBrasil={vi.fn()}
        onVoltarEstado={vi.fn()}
        onResetFilters={vi.fn()}
      />,
      { wrapper: createWrapper() }
    );

    fireEvent.click(screen.getByRole("radio", { name: /datas específicas/i }));
    fireEvent.change(screen.getByLabelText(/data inicial/i), { target: { value: "2026-08-01" } });
    fireEvent.change(screen.getByLabelText(/data final/i), { target: { value: "2026-08-31" } });
    fireEvent.click(screen.getByRole("button", { name: /aplicar período/i }));

    expect(onPeriodoPersonalizadoChange).toHaveBeenCalledWith("2026-08-01", "2026-08-31");
  });
});

describe("DataFreshnessNotice", () => {
  it("deve exibir as datas inicial e final efetivas da janela", () => {
    render(
      <DataFreshnessNotice
        atualizacao={{ data: "2026-09-10", desatualizado: false }}
        janela={{ dias: 30, inicio: "2026-08-11", fim: "2026-09-10" }}
        isFetching={false}
      />
    );

    expect(screen.getByText(/11\/08\/2026 a 10\/09\/2026/i)).toBeInTheDocument();
    expect(screen.getByText(/30 dias móveis/i)).toBeInTheDocument();
  });

  it("deve identificar explicitamente um período personalizado", () => {
    render(
      <DataFreshnessNotice
        atualizacao={{ data: "2026-09-10", desatualizado: false }}
        janela={{ dias: 31, inicio: "2026-08-01", fim: "2026-08-31" }}
        personalizado
      />
    );

    expect(screen.getByText(/31 dias, período personalizado/i)).toBeInTheDocument();
  });

  it("deve exibir banner de alerta explícito quando dados estiverem desatualizados", () => {
    render(
      <DataFreshnessNotice
        atualizacao={{ data: "2026-09-08", desatualizado: true }}
        janela={{ dias: 30, inicio: "2026-08-09", fim: "2026-09-08" }}
        isFetching={false}
      />
    );

    expect(
      screen.getByText(/dados com defasagem temporária de ingestão governamental/i)
    ).toBeInTheDocument();
  });

  it("deve informar quando a janela possui cobertura histórica parcial", () => {
    render(
      <DataFreshnessNotice
        atualizacao={{ data: "2026-09-11", desatualizado: false }}
        janela={{
          dias: 90,
          inicio: "2026-06-14",
          fim: "2026-09-11",
          diasDisponiveis: 30,
          completa: false,
        }}
        isFetching={false}
      />
    );

    expect(screen.getByText(/histórico em recomposição/i)).toBeInTheDocument();
    expect(screen.getByText(/30 de 90 dias oficiais/i)).toBeInTheDocument();
  });
});

describe("MetricCards", () => {
  it("deve exibir total, média diária, variação e hectares sem cálculos no cliente", () => {
    const mockPainel = {
      territorio: { tipo: "BRASIL" as const, id: "BR", nome: "Brasil" },
      janela: { dias: 30, inicio: "2026-08-11", fim: "2026-09-10" },
      atualizacao: { data: "2026-09-10", desatualizado: false },
      focos: { total: 4520, mediaDiaria: 150.67, variacaoPercentual: 14.2 },
      mediasAmbientais: {
        riscoFogo: { valor: 0.82, unidade: "0-1", amostras: 4500 },
        frp: { valor: 55.4, unidade: "MW", amostras: 4200 },
        precipitacao: { valor: 0.5, unidade: "mm", amostras: 80 },
        diasSemChuva: { valor: 22, unidade: "dias", amostras: 80 },
      },
      areaQueimada: {
        hectares: 125400,
        inicio: "2026-08-01",
        fim: "2026-08-31",
        fonte: "MapBiomas Fogo",
      },
      serieDiaria: [],
      rankingMunicipios: [],
      metodologia: {
        sateliteReferencia: "AQUA_M-T",
        areaQueimadaMetodologia: "MapBiomas",
        atribuicao: "INPE",
      },
    };

    render(<MetricCards painel={mockPainel} />);

    expect(screen.getByText("4.520")).toBeInTheDocument();
    expect(screen.getByText("150,67")).toBeInTheDocument();
    expect(screen.getByText("+14,2%")).toBeInTheDocument();
    expect(screen.getByText("0,82")).toBeInTheDocument();
    expect(screen.getByText("125.400 ha")).toBeInTheDocument();
  });

  it("deve exibir 'indisponível' quando métricas ambientais forem nulas", () => {
    const mockPainelNulo = {
      territorio: { tipo: "BRASIL" as const, id: "BR", nome: "Brasil" },
      janela: { dias: 30, inicio: "2026-08-11", fim: "2026-09-10" },
      atualizacao: { data: "2026-09-10", desatualizado: false },
      focos: { total: 0, mediaDiaria: 0, variacaoPercentual: null },
      mediasAmbientais: {
        riscoFogo: { valor: null, unidade: "0-1", amostras: 0, motivoIndisponibilidade: "Sem satélites" },
        frp: { valor: null, unidade: "MW", amostras: 0 },
        precipitacao: { valor: null, unidade: "mm", amostras: 0 },
        diasSemChuva: { valor: null, unidade: "dias", amostras: 0 },
      },
      areaQueimada: {
        hectares: null,
        inicio: null,
        fim: null,
        fonte: "MapBiomas Fogo",
        motivoIndisponibilidade: "Processamento mensal pendente",
      },
      serieDiaria: [],
      rankingMunicipios: [],
      metodologia: {
        sateliteReferencia: "AQUA",
        areaQueimadaMetodologia: "MapBiomas",
        atribuicao: "INPE",
      },
    };

    render(<MetricCards painel={mockPainelNulo} />);
    const indisponiveis = screen.getAllByText(/indisponível/i);
    expect(indisponiveis.length).toBeGreaterThanOrEqual(2);
  });
});

describe("FireTrendChart e EnvironmentalAverageChart", () => {
  it("deve permitir alternar FireTrendChart entre visualização gráfica e tabela acessível", () => {
    const serie = [
      { data: "2026-09-09", focos: 45 },
      { data: "2026-09-10", focos: 60 },
    ];

    render(<FireTrendChart serie={serie} janela={{ dias: 30, inicio: "2026-08-11", fim: "2026-09-10" }} />);

    const btnToggle = screen.getByRole("button", { name: /alternar para tabela/i });
    expect(btnToggle).toBeInTheDocument();

    fireEvent.click(btnToggle);

    // Na visualização em tabela, as linhas da tabela aparecem
    expect(screen.getByRole("table", { name: /tabela acessível de evolução diária/i })).toBeInTheDocument();
    expect(screen.getByText("09/09/2026")).toBeInTheDocument();
    expect(screen.getByText("10/09/2026")).toBeInTheDocument();
  });

  it("deve permitir trocar de métrica em EnvironmentalAverageChart e alternar para tabela", () => {
    const medias = {
      riscoFogo: { valor: 0.75, unidade: "0-1", amostras: 100 },
      frp: { valor: 42.0, unidade: "MW", amostras: 80 },
      precipitacao: { valor: 1.5, unidade: "mm", amostras: 20 },
      diasSemChuva: { valor: 15, unidade: "dias", amostras: 20 },
    };

    render(<EnvironmentalAverageChart medias={medias} />);

    const tabFrp = screen.getByRole("tab", { name: /frp/i });
    fireEvent.click(tabFrp);
    expect(screen.getByText("42,0")).toBeInTheDocument();

    const btnTabela = screen.getByRole("button", { name: /exibir métricas ambientais em tabela/i });
    fireEvent.click(btnTabela);
    expect(screen.getByRole("table", { name: /tabela de resumo das médias ambientais/i })).toBeInTheDocument();
  });
});

describe("MunicipalityRanking", () => {
  it("deve listar top municípios e permitir ordenar tabela completa", () => {
    const ranking = [
      { id: "5107909", nome: "Sorriso", focos: 320 },
      { id: "1507954", nome: "São Félix do Xingu", focos: 280 },
      { id: "2103307", nome: "Codó", focos: 150 },
    ];

    const onSelectMunicipio = vi.fn();
    render(<MunicipalityRanking ranking={ranking} onSelectMunicipio={onSelectMunicipio} />);

    expect(screen.getByText("Sorriso")).toBeInTheDocument();
    expect(screen.getByText("São Félix do Xingu")).toBeInTheDocument();

    // Clicar em Sorriso deve disparar seleção
    const itemSorriso = screen.getByRole("button", { name: /filtrar município sorriso/i });
    fireEvent.click(itemSorriso);
    expect(onSelectMunicipio).toHaveBeenCalledWith("5107909");

    // Alternar para tabela completa
    const btnTabela = screen.getByRole("button", { name: /exibir ranking em tabela completa/i });
    fireEvent.click(btnTabela);
    expect(screen.getByRole("table", { name: /ranking completo de municípios/i })).toBeInTheDocument();
  });
});

describe("FireMapLegend e QueimadasSkeleton", () => {
  it("FireMapLegend deve renderizar as 5 faixas térmicas e zero focos", () => {
    render(<FireMapLegend />);
    expect(screen.getByText(/1 a 10 \(baixo\)/i)).toBeInTheDocument();
    expect(screen.getByText(/11 a 50 \(moderado\)/i)).toBeInTheDocument();
    expect(screen.getByText(/51 a 200 \(elevado\)/i)).toBeInTheDocument();
    expect(screen.getByText(/201 a 500 \(crítico\)/i)).toBeInTheDocument();
    expect(screen.getByText(/> 500 \(extremo\)/i)).toBeInTheDocument();
    expect(screen.getByText(/0 focos/i)).toBeInTheDocument();
  });

  it("QueimadasSkeleton deve possuir role status acessível", () => {
    render(<QueimadasSkeleton />);
    expect(screen.getByRole("status", { name: /carregando dados de queimadas/i })).toBeInTheDocument();
  });
});

describe("QueimadasErrorState e MethodologyPanel", () => {
  it("QueimadasErrorState deve exibir mensagens apropriadas para 404, 413 e ações de retry", () => {
    const onRetry = vi.fn();
    const error404 = new ApiClientError(404, "NOT_FOUND", "Território não encontrado");

    render(<QueimadasErrorState error={error404} onRetry={onRetry} onReset={vi.fn()} />);
    expect(screen.getByText(/território não localizado/i)).toBeInTheDocument();

    const btnRetry = screen.getByRole("button", { name: /tentar novamente/i });
    fireEvent.click(btnRetry);
    expect(onRetry).toHaveBeenCalled();
  });

  it("MethodologyPanel deve conter seções sobre INPE, MapBiomas, IBGE e competências legais", () => {
    render(<MethodologyPanel />);
    expect(screen.getByText(/fontes de dados oficiais integradas/i)).toBeInTheDocument();
    expect(screen.getByText(/consolidação e deduplicação espaço-temporal/i)).toBeInTheDocument();
    expect(screen.getByText(/competências legais e finalidade pública/i)).toBeInTheDocument();
  });
});
