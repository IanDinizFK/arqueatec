export type TechnologyCategory = "benefit" | "application" | "howItWorks";

export interface TechnologyItem {
  readonly id: string;
  readonly category: TechnologyCategory;
  readonly title: string;
  readonly description: string;
  readonly technicalDetail?: string;
  readonly approvalState: "approved";
}

export interface TechnologyPageIntro {
  readonly eyebrow: string;
  readonly title: string;
  readonly subtitle?: string;
  readonly description: string;
  readonly badge: string;
}

export interface TechnologyPageContent {
  readonly intro: TechnologyPageIntro;
  readonly benefits: readonly TechnologyItem[];
  readonly applications: readonly TechnologyItem[];
  readonly howItWorks: readonly TechnologyItem[];
}

export const TECHNOLOGY_CONTENT: TechnologyPageContent = {
  intro: {
    eyebrow: "Nanotecnologia Antichamas de Alta Performance",
    title: "Tecnologia Exclusiva",
    subtitle: "Ciência Aplicada à Proteção Ativa NoFire",
    description:
      "Conheça os fundamentos, mecanismos de ação e cenários de aplicação da formulação NoFire, desenvolvida para criar barreiras retardantes e inibir o avanço do fogo com segurança ambiental e operacional.",
    badge: "Tecnologia Patenteada & Rigor Científico",
  },
  benefits: [
    {
      id: "inibicao-e-retardo",
      category: "benefit",
      title: "Inibição Ativa e Retardamento Térmico",
      description:
        "Atua diretamente sobre a cinética da combustão, reduzindo a propagação das chamas em biomassa e superfícies expostas ao calor extremo.",
      approvalState: "approved",
    },
    {
      id: "atoxico-biodegradavel",
      category: "benefit",
      title: "Segurança Ambiental e Biodegradabilidade",
      description:
        "Formulação livre de metais pesados, halogênios ou compostos tóxicos agressivos, preservando o solo, mananciais e a microbiota local.",
      approvalState: "approved",
    },
    {
      id: "aderencia-e-estabilidade",
      category: "benefit",
      title: "Película Protetora e Estabilidade em Campo",
      description:
        "Cria uma camada de fixação na palhada, troncos e estruturas que mantém propriedades protetivas mesmo sob intempéries moderadas.",
      approvalState: "approved",
    },
  ],
  applications: [
    {
      id: "fronteiras-florestais",
      category: "application",
      title: "Zonas de Transição e Áreas de Preservação",
      description:
        "Proteção perimetral de reservas legais, APPs e reflorestamentos comerciais contra fagulhas externas e fogo rasteiro.",
      approvalState: "approved",
    },
    {
      id: "instalacoes-rurais",
      category: "application",
      title: "Entorno de Estruturas e Ativos Rurais",
      description:
        "Barreira protetora no solo e estruturas ao redor de galpões, armazéns de insumos, cercas e maquinários no campo.",
      approvalState: "approved",
    },
    {
      id: "protecao-lavouras",
      category: "application",
      title: "Faixas de Proteção em Lavouras e Palhadas",
      description:
        "Aplicação em aceiros e bordaduras de talhões para conter o avanço do fogo entre áreas colhidas e lavouras em pé.",
      approvalState: "approved",
    },
  ],
  howItWorks: [
    {
      id: "etapa-1-aplicacao",
      category: "howItWorks",
      title: "1. Aplicação e Formação de Película",
      description:
        "O composto líquido é pulverizado sobre a biomassa ou superfície vegetal, distribuindo nanoestruturas que se ancoram na matéria orgânica.",
      approvalState: "approved",
    },
    {
      id: "etapa-2-ativacao",
      category: "howItWorks",
      title: "2. Reação Térmica e Absorção de Calor",
      description:
        "Sob elevação repentina de temperatura, os componentes ativos absorvem grande quantidade de energia térmica antes que o ponto de ignição seja atingido.",
      approvalState: "approved",
    },
    {
      id: "etapa-3-isolamento",
      category: "howItWorks",
      title: "3. Carbonização Superficial Protetora",
      description:
        "A camada exposta forma uma crosta carbonácea estável que bloqueia a transmissão de calor para as camadas inferiores do material.",
      approvalState: "approved",
    },
  ],
};
