/**
 * Fixtures simuladas para os testes end-to-end do Playwright.
 */
export const MOCK_PAINEL_BRASIL = {
  territorio: { tipo: "BRASIL", id: "BR", nome: "Brasil" },
  janela: { dias: 30, inicio: "2026-08-11", fim: "2026-09-10" },
  atualizacao: { data: "2026-09-10", desatualizado: false },
  focos: { total: 18450, mediaDiaria: 615.0, variacaoPercentual: -4.5 },
  mediasAmbientais: {
    riscoFogo: { valor: 0.78, unidade: "0-1", amostras: 18400 },
    frp: { valor: 48.2, unidade: "MW", amostras: 17500 },
    precipitacao: { valor: 1.1, unidade: "mm", amostras: 350 },
    diasSemChuva: { valor: 19, unidade: "dias", amostras: 350 },
  },
  areaQueimada: {
    hectares: 340000,
    inicio: "2026-08-01",
    fim: "2026-08-31",
    fonte: "MapBiomas Fogo",
  },
  serieDiaria: [
    { data: "2026-09-08", focos: 580 },
    { data: "2026-09-09", focos: 610 },
    { data: "2026-09-10", focos: 655 },
  ],
  rankingMunicipios: [
    { id: "5107909", nome: "Sorriso", focos: 950 },
    { id: "1507954", nome: "São Félix do Xingu", focos: 840 },
    { id: "2103307", nome: "Codó", focos: 620 },
  ],
  metodologia: {
    sateliteReferencia: "AQUA_M-T",
    areaQueimadaMetodologia: "MapBiomas Monitor do Fogo",
    atribuicao: "INPE BDQueimadas",
  },
};

export const MOCK_ESTADOS = {
  janela: { inicio: "2026-08-11", fim: "2026-09-10" },
  itens: [
    { id: "51", nome: "Mato Grosso", focos: 5400 },
    { id: "15", nome: "Pará", focos: 4200 },
    { id: "21", nome: "Maranhão", focos: 2800 },
    { id: "25", nome: "Paraíba", focos: 320 },
  ],
  atualizacao: { data: "2026-09-10", desatualizado: false },
};

export const MOCK_MUNICIPIOS_MT = {
  janela: { inicio: "2026-08-11", fim: "2026-09-10" },
  itens: [
    { id: "5107909", nome: "Sorriso", focos: 950 },
    { id: "5107925", nome: "Sinop", focos: 430 },
  ],
  atualizacao: { data: "2026-09-10", desatualizado: false },
};

export const MOCK_FOCOS_MT = {
  type: "FeatureCollection",
  totalFocos: 2,
  agrupado: false,
  features: [
    {
      type: "Feature",
      geometry: { type: "Point", coordinates: [-55.71, -12.54] },
      properties: {
        tipo: "PONTO",
        id: 101,
        satelite: "AQUA_M-T",
        instanteGmt: "2026-09-10T17:30:00Z",
        municipioIbge: "5107909",
        estadoIbge: "51",
      },
    },
    {
      type: "Feature",
      geometry: { type: "Point", coordinates: [-55.51, -11.86] },
      properties: {
        tipo: "PONTO",
        id: 102,
        satelite: "TERRA_M-M",
        instanteGmt: "2026-09-10T14:15:00Z",
        municipioIbge: "5107925",
        estadoIbge: "51",
      },
    },
  ],
};
