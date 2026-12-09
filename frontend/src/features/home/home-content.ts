export type ContentStatus = "published" | "pending";

export interface HomeHighlight {
  readonly id: string;
  readonly eyebrow: string;
  readonly title: string;
  readonly description: string;
  readonly href: string;
  readonly status: ContentStatus;
  readonly fallbackMessage?: string;
  readonly actionLabel?: string;
}

export interface CredibilityPillar {
  readonly id: string;
  readonly title: string;
  readonly description: string;
}

export interface StatMetric {
  readonly value: string;
  readonly label: string;
  readonly detail?: string;
}

export interface HomeHeroContent {
  readonly eyebrow?: string;
  readonly title: string;
  readonly description: string;
  readonly nationalContext?: string;
  readonly statMetrics?: readonly StatMetric[];
  readonly primaryAction: {
    readonly label: string;
    readonly href: string;
  };
  readonly secondaryAction: {
    readonly label: string;
    readonly href: string;
  };
}

export interface HomeBenefitItem {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly highlight: string;
}

export interface HomeCertificationItem {
  readonly id: string;
  readonly badge: string;
  readonly title: string;
  readonly description: string;
  readonly institution: string;
}

export interface HomeHowItWorksStep {
  readonly step: string;
  readonly title: string;
  readonly description: string;
}

export interface HomePartnerItem {
  readonly id: string;
  readonly name: string;
  readonly role: string;
  readonly category?: string;
  readonly logo?: string;
  readonly url?: string;
  readonly highlight?: string;
}

export type BenefitItem = HomeBenefitItem;
export type CertificationItem = HomeCertificationItem;
export type HowItWorksStep = HomeHowItWorksStep;
export type HowItWorksItem = HomeHowItWorksStep;
export type PartnerItem = HomePartnerItem;

export interface HomeContent {
  readonly hero: HomeHeroContent;
  readonly credibility: {
    readonly eyebrow: string;
    readonly title: string;
    readonly description: string;
    readonly pillars: readonly CredibilityPillar[];
    readonly deepLink?: {
      readonly label: string;
      readonly href: string;
    };
  };
  readonly benefits: readonly HomeBenefitItem[];
  readonly certifications: readonly HomeCertificationItem[];
  readonly howItWorks: readonly HomeHowItWorksStep[];
  readonly partners: readonly HomePartnerItem[];
  readonly fieldHighlight: HomeHighlight;
  readonly connection: {
    readonly eyebrow: string;
    readonly title: string;
    readonly description: string;
    readonly action: {
      readonly label: string;
      readonly href: string;
    };
  };
}

export const HOME_APPROVED_CONTENT: HomeContent = {
  hero: {
    title: "NoFire: EFICIÊNCIA EM NANOTECNOLOGIA | CIÊNCIA | CONTRA O FOGO",
    description:
      "Na Arqueatec, transformamos a pesquisa em nanotecnologia em proteção real no campo. O NoFire cria uma barreira ativa contra incêndios florestais e agrícolas, ajudando produtores a proteger a safra, o patrimônio e a reserva legal com uma solução biodegradável e de baixo impacto ambiental.",
    nationalContext:
      "O Brasil registra anualmente mais de 20 milhões de hectares consumidos por queimadas. Perdas de safras, destruição de aceiros e custos astronômicos de água demandam uma nova resposta tecnológica.",
    // statMetrics: [
    //   {
    //     value: "+20M ha",
    //     label: "Área atingida pelo fogo/ano no Brasil",
    //     detail: "Dados consolidados MapBiomas / INPE",
    //   },
    //   {
    //     value: "-61%",
    //     label: "No tempo de contenção de chamas",
    //     detail: "Validação experimental comprovada",
    //   },
    //   {
    //     value: "-63%",
    //     label: "Redução no consumo de água",
    //     detail: "Economia hídrica drástica em campo",
    //   },
    //   {
    //     value: "24 horas",
    //     label: "Barreira protetora ativa",
    //     detail: "Aderência contínua à biomassa",
    //   },
    // ],
    primaryAction: {
      label: "Conheça a Tecnologia NoFire",
      href: "/tecnologia-exclusiva",
    },
    secondaryAction: {
      label: "Fale com a Arqueatec",
      href: "/fale-com-a-arqueatec",
    },
  },
  credibility: {
    eyebrow: "Base Científica & Rigor Técnico",
    title: "Ciência aplicada com comprovação e compromisso sustentável",
    description:
      "A Arqueatec transforma pesquisa avançada em tecnologia de proteção contra o fogo, priorizando segurança operacional, preservação de ecossistemas e transparência técnica.",
    pillars: [
      {
        id: "atoxico",
        title: "Formulação Atóxica e Biodegradável",
        description:
          "Composição química segura para operadores, animais e vegetação nativa, sem geração de resíduos perigosos ou agressão ao solo.",
      },
      {
        id: "barreira",
        title: "Ação Rápida e Barreira Ativa",
        description:
          "Inibe o início da combustão e retarda a propagação das chamas em biomassa e estruturas vulneráveis.",
      },
      {
        id: "pesquisa",
        title: "Desenvolvimento Científico Rigoroso",
        description:
          "Nascida de protocolos de pesquisa acadêmica e testes laboratoriais sistemáticos voltados aos desafios reais do agronegócio.",
      },
    ],
    deepLink: {
      label: "Entenda os fundamentos da Tecnologia",
      href: "/tecnologia-exclusiva",
    },
  },
  benefits: [
    {
      id: "ben-biodegradavel",
      title: "Biodegradável & Atóxico",
      description:
        "Isento de compostos halogenados e metais pesados. Protege a microbiota do solo, não contamina nascentes e respeita a fauna local.",
      highlight: "Segurança ecológica completa para a lavoura",
    },
    {
      id: "ben-barreira",
      title: "Proteção Térmica Prolongada",
      description:
        "Permanece ativo por até 24 horas sobre a matéria vegetal, formando película que isola o oxigênio e evita reacendimentos.",
      highlight: "Prevenção ativa antes do avanço do fogo",
    },
    {
      id: "ben-agua",
      title: "Economia de até -63% de Água",
      description:
        "Multiplica o poder de abatimento térmico com uma fração do volume hídrico habitualmente demandado em aceiros e combate.",
      highlight: "Sustentabilidade hídrica em períodos de seca",
    },
    {
      id: "ben-maquinario",
      title: "Compatível diversos equipamentos",
      description:
        "Viscosidade ajustada para aplicação em pulverizadores agrícolas convencionais, como carros-pipa, bombas costais, picapes, drones e aviões.",
      highlight: "Sem necessidade de maquinário especial",
    },
    {
      id: "ben-classe-a",
      title: "Eficiência Máxima em Fogo Classe A",
      description:
        "Atua com precisão no combate a incêndios em materiais sólidos, como eucalipto, cavaco (biomassa), palha, pastagens secas e estruturas de madeira perimetrais.",
      highlight: "Proteção sob medida",
    },
    {
      id: "ben-tropa",
      title: "Redução do Desgaste da Tropa",
      description:
        "Com a redução do tempo de combate e o menor volume de água demandado, a necessidade de reabastecimento diminui.",
      highlight: "Maior eficiência da tropa",
    },
  ],
  certifications: [
    {
      id: "cert-nbr-17044",
      badge: "Eficiência",
      title: "Certificação ABNT NBR 17044:2022",
      description:
        "Estabelece os requisitos, métodos de ensaio e diretrizes gerais para a utilização de aditivos para água de combate a incêndio e comprovação de sua eficiência.",
      institution: "Laboratório Acreditado pelo Inmetro",
    },
    {
      id: "cert-ecotox",
      badge: "Ecotoxicidade",
      title: "ABNT NBR 12713:2022",
      description:
        "Ensaios de toxicidade aguda com o microcrustáceo Daphnia magna, atestando a inocuidade e a segurança aos ecossistemas aquáticos.",
      institution: "Laboratório Certificado",
    },
    {
      id: "cert-nbr-15088",
      badge: "Ecotoxicidade",
      title: "ABNT NBR 15088:2022",
      description:
        "Ensaios de toxicidade aguda com o peixe Danio rerio, atestando a inocuidade e a preservação da fauna aquática.",
      institution: "Laboratório Certificado (análise em andamento)",
    },
    {
      id: "cert-nbr-12648",
      badge: "Ecotoxicidade",
      title: "ABNT NBR 12648:2023",
      description:
        "Ensaios de toxicidade com a alga Raphidocelis subcapitata (P. subcapitata), atestando a inocuidade e a preservação dos organismos primários aquáticos.",
      institution: "Laboratório Certificado (análise em andamento)",
    },
    {
      id: "cert-nbr-15411",
      badge: "Ecotoxicidade",
      title: "ABNT NBR 15411-3:2021",
      description:
        "Ensaios de toxicidade aguda com a bactéria luminescente Vibrio fischeri, atestando a inocuidade e a integridade microbiológica.",
      institution: "Laboratório Certificado (análise em andamento)",
    },
    {
      id: "cert-oecd-207",
      badge: "Ecotoxicidade",
      title: "OECD 207",
      description:
        "Ensaios de toxicidade aguda em minhocas (Eisenia andrei), comprovando a segurança e a integridade biológica do solo.",
      institution: "Laboratório Certificado (análise em andamento)",
    },
    {
      id: "cert-oecd-214",
      badge: "Ecotoxicidade",
      title: "OECD 214",
      description:
        "Ensaios de toxicidade aguda por contato em abelhas africanizadas (Apis mellifera), atestando a inocuidade e a preservação dos polinizadores.",
      institution: "Laboratório Certificado (análise em andamento)",
    },
  ],
  howItWorks: [
    {
      step: "01",
      title: "Aplicação em Aceiro ou Frente Térmica",
      description:
        "Pulverização preventiva em faixas de aceiro ou aplicação direta sobre focos iniciais com pulverizadores terrestres ou aéreos.",
    },
    {
      step: "02",
      title: "Formação da Película Nanométrica",
      description:
        "O nanobiogel adere uniformemente à palhada e folhas, criando um escudo microscópico que impede a absorção de oxigênio.",
    },
    {
      step: "03",
      title: "Autoextinção e Bloqueio da Queima",
      description:
        "Sob contato com o calor extremo, a película expande em crosta mineral inerte, quebrando o ciclo de sustentação das chamas.",
    },
  ],
  partners: [
    {
      id: "p-ufpe",
      name: "UFPE",
      role: "Universidade Federal de Pernambuco",
      category: "Academia & Pesquisa",
      logo: "/assets/parceiros/ufpe.png",
      highlight: "Núcleo de Ciência dos Materiais e Patente",
    },
    {
      id: "p-parquetec",
      name: "Parque.Tec UFPE",
      role: "Parque Tecnológico e Incubação",
      category: "Ecossistema de Inovação",
      logo: "/assets/parceiros/parquetec.svg",
      highlight: "Incubação e Infraestrutura Científica",
    },
    {
      id: "p-facepe",
      name: "FACEPE",
      role: "Fundação de Amparo à Ciência e Tecnologia de PE",
      category: "Fomento Governamental",
      logo: "/assets/parceiros/facepe.svg",
      highlight: "Apoio a Projetos de Inovação e P&D",
    },
    {
      id: "frontier-tech-hub",
      name: "Frontier Tech Hub",
      role: "FCDO / UK Government",
      category: "Aceleração Internacional",
      logo: "/assets/parceiros/frontier-tech-hub.svg",
      highlight: "Fase de Scale-Up Internacional",
    },
    {
      id: "IncubaScience",
      name: "IncubaScience",
      role: "Bioincubadora DeepTech",
      category: "Biotecnologia Aplicada",
      logo: "/assets/parceiros/incuba-science.svg",
      highlight: "Desenvolvimento Bioquímico Acelerado",
    },
  ],
  fieldHighlight: {
    id: "resultados-campo",
    eyebrow: "Protocolo em campo",
    title: "NoFire no III Estágio de Combate a Incêndio Florestal",
    description:
      "Veja o registro da atividade realizada com o 3º Comando Regional de Bombeiro Militar, em Patos (PB), sob vegetação seca, terreno inclinado e temperaturas acima de 35 °C.",
    href: "/resultados-em-campo",
    status: "published",
    actionLabel: "Ver registro e vídeo",
  },
  connection: {
    eyebrow: "Conexão Institucional",
    title: "Pronto para proteger sua operação com o NoFire?",
    description:
      "Entre em contato com nossos especialistas para entender como a nanotecnologia NoFire pode atender sua propriedade agrícola, agroindústria ou projeto florestal.",
    action: {
      label: "Fale com a Arqueatec",
      href: "/fale-com-a-arqueatec",
    },
  },
};
