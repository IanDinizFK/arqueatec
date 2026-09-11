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

export interface HomeNewsItem {
  readonly id: string;
  readonly tag: string;
  readonly date?: string;
  readonly title: string;
  readonly excerpt: string;
  readonly fullContent?: string;
  readonly image: string;
  readonly alt: string;
  readonly href: string;
}

export type BenefitItem = HomeBenefitItem;
export type CertificationItem = HomeCertificationItem;
export type HowItWorksStep = HomeHowItWorksStep;
export type HowItWorksItem = HomeHowItWorksStep;
export type PartnerItem = HomePartnerItem;
export type NewsItem = HomeNewsItem;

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
  readonly news: readonly HomeNewsItem[];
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
      institution: "Laboratório em análise",
    },
    {
      id: "cert-nbr-12648",
      badge: "Ecotoxicidade",
      title: "ABNT NBR 12648:2023",
      description:
        "Ensaios de toxicidade com a alga Raphidocelis subcapitata (P. subcapitata), atestando a inocuidade e a preservação dos organismos primários aquáticos.",
      institution: "Laboratório em análise",
    },
    {
      id: "cert-nbr-15411",
      badge: "Ecotoxicidade",
      title: "ABNT NBR 15411-3:2021",
      description:
        "Ensaios de toxicidade aguda com a bactéria luminescente Vibrio fischeri, atestando a inocuidade e a integridade microbiológica.",
      institution: "Laboratório em análise",
    },
    {
      id: "cert-oecd-207",
      badge: "Ecotoxicidade",
      title: "OECD 207",
      description:
        "Ensaios de toxicidade aguda em minhocas (Eisenia andrei), comprovando a segurança e a integridade biológica do solo.",
      institution: "Laboratório em análise",
    },
    {
      id: "cert-oecd-214",
      badge: "Ecotoxicidade",
      title: "OECD 214",
      description:
        "Ensaios de toxicidade aguda por contato em abelhas africanizadas (Apis mellifera), atestando a inocuidade e a preservação dos polinizadores.",
      institution: "Laboratório em análise",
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
  news: [
    {
      id: "noticia-missao-espanha",
      tag: "Expansão Global",
      date: "12 de agosto de 2026",
      title: "Missão Global.PE Espanha: Arqueatec Leva NoFire à Europa",
      excerpt:
        "Aprovada no Edital FACEPE 22/2026, a Arqueatec embarca em setembro para missão na Andaluzia (Málaga, Sevilha e Granada) contra incêndios florestais.",
      fullContent:
        "Em julho de 2026, a Espanha decretou, pela primeira vez na história, estado de emergência nacional por incêndios florestais. Mais de 100 mil hectares queimados. Milhares de pessoas evacuadas.\n\nDo outro lado do Atlântico, em Recife, passamos os últimos anos desenvolvendo uma resposta: o NOFIRE, um nanobiogel retardante de chamas que cria uma barreira protetora sobre a vegetação, ativa por até 24h e que apaga fogo em menos tempo, usando menos água.\n\nAgora essas duas histórias se cruzam: a Arqueatec foi aprovada no Edital nº 22/2026 da FACEPE — Global.PE: Espanha. Em setembro, embarcamos para uma missão de imersão na Andaluzia: Málaga, Sevilla e Granada, com participação na Feira AI – Andalus Innovation Venture e reuniões com parques tecnológicos, universidades e potenciais parceiros de distribuição.",
      image: "/assets/news/news-missao-espanha.jpg",
      alt: "Missão Global.PE Espanha - NoFire aprovado FACEPE 22/2026",
      href: "/fale-com-a-arqueatec",
    },

    {
      id: "noticia-premio-fortec",
      tag: "Premiação Nacional",
      date: "21 de julho de 2026",
      title: "UFPE Vence o Prêmio Fortec de Inovação 2026 com o Caso NoFire",
      excerpt:
        "Premiação nacional reconhece a patente do NoFire, desenvolvida no BSTR/UFPE pelo prof. Severino Alves Jr. e transferida para a startup Arqueatec.",
      fullContent:
        "A UFPE venceu o Prêmio Fortec de Inovação 2026 com o caso “NoFire: retardantes de chamas à base de biogel”. A premiação, na categoria Patente Concedida ou Pedido de Patente, foi entregue durante o XX Encontro Nacional do Fórum Nacional de Gestores de Inovação e Transferência de Tecnologia (Fortec), principal fórum brasileiro voltado à gestão da inovação, propriedade intelectual e transferência de tecnologia.\n\nO NoFire é resultado dos estudos conduzidos pelo professor Severino Alves Júnior, líder do Laboratório de Terras Raras (BSTR), do Departamento de Química Fundamental (DQF), do Centro de Ciências Exatas e da Natureza (CCEN). O desenvolvimento da tecnologia é fruto da produção científica realizada na UFPE, apoiada pelas ações da Pró-Reitoria de Pesquisa e Inovação (Propesqi) voltadas ao fortalecimento da pesquisa e ao suporte aos pesquisadores. Após o desenvolvimento da tecnologia, o passo seguinte foi transformar o conhecimento em oportunidade de inovação.\n\nFoi nesse contexto que José Yago Rodrigues, egresso do doutorado no DQF, fundou a Arqueatec, startup criada para levar a tecnologia desenvolvida na UFPE para o mercado. O crescimento da empresa ocorreu dentro do ecossistema de inovação da Universidade, uma vez que a Arqueatec participou do programa de pré-incubação, foi incubada pelo Parque Tecnológico e Científico da UFPE (Parque.TeC) e, após consolidar seu modelo de negócio e alcançar maturidade empresarial e financeira, tornou-se empresa associada ao Parque.TeC.\n\nO processo para levar a inovação para o mercado contou com o apoio da Diretoria de Inovação (Dine) da Universidade. A unidade foi responsável pela proteção da propriedade intelectual da tecnologia, pela gestão do ativo tecnológico e pela negociação e formalização do contrato de licenciamento para a Arqueatec, viabilizando a transferência da tecnologia desenvolvida na UFPE para o setor produtivo. Para Giovannia Pereira, diretora de Inovação da UFPE, a escolha do NoFire refletiu a força desse percurso.",
      image: "/assets/news/news-premio-fortec.jpg",
      alt: "Premiação Fortec 2026 - Política de Inovação da UFPE e Arqueatec com o NoFire",
      href: "/quem-somos",
    },
    {
      id: "noticia-frontier-tech-hub",
      tag: "Escala & Inovação",
      date: "29 de maio de 2026",
      title: "Arqueatec Selecionada para a Fase de Scale-Up do Frontier Tech Hub",
      excerpt:
        "Fomos selecionados para a fase de scale-up do conceituado programa internacional de inovação tecnológica da FCDO / UK Government.",
      fullContent:
        "Estamos entusiasmados em anunciar que fomos selecionados para a fase de scale-up do Frontier Tech Hub, programa da FCDO / UK Government.\nParabéns a todo o time da Arqueatec e seus apoiadores!",
      image: "/assets/news/news-frontier-tech-hub.jpg",
      alt: "Aprovados Frontier Tech Hub Scale-Up Phase Maio a Dezembro 2026",
      href: "/quem-somos",
    },
    {
      id: "noticia-certificacao-nbr17044",
      tag: "Certificação",
      date: "11 de julho de 2025",
      title: "NoFire Conquista Certificação ABNT NBR 17044:2022",
      excerpt:
        "Nosso nanobiogel antichamas acaba de conquistar a certificação NBR 17044:2022, atestando eficácia, biodegradabilidade e segurança técnica na prevenção de incêndios.",
      fullContent:
        "É com grande orgulho que anunciamos que o NoFire, nosso nanobiogel antichamas, acaba de conquistar a certificação NBR 17044:2022! 🔥\nEssa norma brasileira atesta a eficácia e segurança de produtos para prevenção de incêndios, reforçando o compromisso da ArqueaTEC com soluções sustentáveis, inovadoras e de alta performance.\nComprovadamente eficaz, biodegradável e seguro para o meio ambiente, o NoFire avança mais um passo em direção ao mercado com credibilidade e respaldo técnico.",
      image: "/assets/news/news-nbr-17044.jpg",
      alt: "NoFire Conquista Certificação NBR 17044/2022",
      href: "/tecnologia-exclusiva",
    },
  ],
  fieldHighlight: {
    id: "resultados-campo",
    eyebrow: "Campo em Destaque",
    title: "Resultados em Campo",
    description:
      "Acompanhe o comportamento da tecnologia NoFire aplicada em propriedades e condições operacionais reais, garantindo proteção de perímetros e safras.",
    href: "/resultados-em-campo",
    status: "published",
    actionLabel: "Ver Resultados em Campo",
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
