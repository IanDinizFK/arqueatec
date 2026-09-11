export type TechnologyCategory = "benefit" | "application" | "howItWorks";

export interface TechnologyItem {
  readonly id: string;
  readonly category: TechnologyCategory;
  readonly title: string;
  readonly description: string;
  readonly technicalDetail: string;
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
      technicalDetail:
        "Interrompe a reação em cadeia do fogo ao resfriar e isolar termicamente o material combustível vulnerável.",
      approvalState: "approved",
    },
    {
      id: "atoxico-biodegradavel",
      category: "benefit",
      title: "Segurança Ambiental e Biodegradabilidade",
      description:
        "Formulação livre de metais pesados, halogênios ou compostos tóxicos agressivos, preservando o solo, mananciais e a microbiota local.",
      technicalDetail:
        "Compostos biodegradáveis que se degradam naturalmente sem gerar passivos ambientais na lavoura ou na mata nativa.",
      approvalState: "approved",
    },
    {
      id: "aderencia-e-estabilidade",
      category: "benefit",
      title: "Película Protetora e Estabilidade em Campo",
      description:
        "Cria uma camada de fixação na palhada, troncos e estruturas que mantém propriedades protetivas mesmo sob intempéries moderadas.",
      technicalDetail:
        "Compatível com pulverização convencional terrestre ou aérea sem causar corrosão nos equipamentos agrícolas.",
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
      technicalDetail:
        "Intervenção preventiva nas margens de estradas, ferrovias e perímetros florestais vulneráveis.",
      approvalState: "approved",
    },
    {
      id: "instalacoes-rurais",
      category: "application",
      title: "Entorno de Estruturas e Ativos Rurais",
      description:
        "Barreira protetora no solo e estruturas ao redor de galpões, armazéns de insumos, cercas e maquinários no campo.",
      technicalDetail:
        "Aplicação localizada em infraestruturas críticas suscetíveis a queima acidental ou quebras de isolamento físico.",
      approvalState: "approved",
    },
    {
      id: "protecao-lavouras",
      category: "application",
      title: "Faixas de Proteção em Lavouras e Palhadas",
      description:
        "Aplicação em aceiros químicos e bordaduras de talhões para conter o avanço do fogo entre áreas colhidas e lavouras em pé.",
      technicalDetail:
        "Criação de corredores estratégicos de contenção em canaviais, plantios de grãos e pastagens produtivas.",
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
      technicalDetail:
        "Cobertura homogênea adaptável a pulverizadores agrícolas convencionais de barra, canhão ou aplicação aérea.",
      approvalState: "approved",
    },
    {
      id: "etapa-2-ativacao",
      category: "howItWorks",
      title: "2. Reação Térmica e Absorção de Calor",
      description:
        "Sob elevação repentina de temperatura, os componentes ativos absorvem grande quantidade de energia térmica antes que o ponto de ignição seja atingido.",
      technicalDetail:
        "Formação de microbarreira endotérmica com liberação de vapor inerte que atenua o oxigênio em contato imediato com a fibra.",
      approvalState: "approved",
    },
    {
      id: "etapa-3-isolamento",
      category: "howItWorks",
      title: "3. Carbonização Superficial Protetora",
      description:
        "A camada exposta forma uma crosta carbonácea estável que bloqueia a transmissão de calor para as camadas inferiores do material.",
      technicalDetail:
        "Protege a estrutura subjacente, extinguindo a combustão contínua e evitando reignição espontânea sob calor residual.",
      approvalState: "approved",
    },
  ],
};
