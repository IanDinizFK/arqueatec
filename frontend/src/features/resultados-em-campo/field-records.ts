export type FieldRecordKind = "fieldTest" | "application";

export interface FieldFact {
  readonly value: string;
  readonly label: string;
}

export interface FieldMediaConfig {
  readonly status: "available" | "comingSoon";
  readonly youtubeId?: string;
  readonly title: string;
  readonly description: string;
  readonly credit: string;
}

export interface FieldRecord {
  readonly id: string;
  readonly kind: FieldRecordKind;
  readonly eyebrow: string;
  readonly title: string;
  readonly summary: string;
  readonly location?: string;
  readonly context: string;
  readonly activity: string;
  readonly outcome: string;
  readonly interpretationNote: string;
  readonly facts?: readonly FieldFact[];
  readonly participants?: readonly string[];
  readonly acknowledgements?: string;
  readonly englishSummary?: string;
  readonly media: FieldMediaConfig;
}

export interface FieldRecordsPageIntro {
  readonly eyebrow: string;
  readonly title: string;
  readonly description: string;
  readonly badge: string;
}

export const KIND_LABELS: Record<FieldRecordKind, string> = {
  fieldTest: "Protocolo em campo",
  application: "Aplicação demonstrativa",
};

export const FIELD_PAGE_INTRO: FieldRecordsPageIntro = {
  eyebrow: "NoFire em situações reais",
  title: "Do laboratório para o campo",
  description:
    "Cada registro reúne o contexto, quem participou e o que foi observado — para mostrar a tecnologia fora do laboratório sem apagar os limites de cada experiência.",
  badge: "Resultados em campo",
};

export const FIELD_RECORDS: readonly FieldRecord[] = [
  {
    id: "ecif-cbmpb-patos",
    kind: "fieldTest",
    eyebrow: "III Estágio de Combate a Incêndio Florestal",
    title: "NOFIRE testado com o Corpo de Bombeiros Militar da Paraíba",
    summary:
      "A Arqueatec acompanhou uma atividade de campo do 3º Comando Regional de Bombeiro Militar, em Patos (PB), para observar o NOFIRE como barreira de proteção em um cenário severo do sertão.",
    location: "Patos, Paraíba",
    context:
      "Vegetação seca, terreno inclinado, umidade abaixo de 7% e temperatura acima de 35 °C compuseram o cenário informado para a atividade.",
    activity:
      "O produto foi aplicado como barreira de proteção durante o III ECIF, em uma instrução prática com a participação de 20 bombeiros militares. A SEMAS-PB apoiou uma das instruções.",
    outcome:
      "Segundo o registro fornecido pela Arqueatec, o NOFIRE demonstrou eficiência como barreira de proteção durante os testes realizados e foi aprovado nessa atividade de campo.",
    interpretationNote:
      "Este conteúdo documenta a atividade e as condições informadas pela Arqueatec. O resultado deve ser interpretado dentro desse cenário e não como garantia universal para qualquer incêndio, terreno ou forma de aplicação.",
    facts: [
      { value: "20", label: "bombeiros militares participantes" },
      { value: "< 7%", label: "umidade registrada no cenário" },
      { value: "> 35 °C", label: "temperatura durante a atividade" },
    ],
    participants: [
      "Corpo de Bombeiros Militar do Estado da Paraíba",
      "3º Comando Regional de Bombeiro Militar",
      "SEMAS-PB",
    ],
    acknowledgements:
      "Agradecimento ao Oficial Idylgeikson, ao Major Benevaldo e aos militares envolvidos pela autorização, colaboração e profissionalismo.",
    media: {
      status: "available",
      youtubeId: "SmSEZIfDxSU",
      title: "NOFIRE durante o III ECIF, em Patos (PB)",
      description:
        "Registro audiovisual da atividade de campo em que o NOFIRE foi aplicado como barreira de proteção em vegetação seca do sertão paraibano.",
      credit: "Arqueatec",
    },
  },
  {
    id: "barreira-agricola",
    kind: "application",
    eyebrow: "Proteção de áreas agrícolas",
    title: "Uma barreira para ajudar a conter o avanço do fogo",
    summary:
      "Em áreas agrícolas, o NoFire é aplicado sobre a vegetação para formar uma faixa de proteção e ajudar a reduzir a propagação do fogo.",
    context:
      "A aplicação é voltada à proteção de lavouras, do solo e das pessoas que vivem e trabalham no campo.",
    activity:
      "O registro audiovisual apresenta o uso do produto como barreira de proteção em ambiente agrícola.",
    outcome:
      "A demonstração comunica a finalidade preventiva da barreira. Dados comparativos ou métricas de desempenho não foram informados para este registro.",
    interpretationNote:
      "As condições de aplicação devem ser avaliadas para cada área. Este registro não substitui orientação técnica nem protocolos de segurança e combate a incêndio.",
    englishSummary:
      "NoFire works as a protective barrier, helping prevent fire from spreading in agricultural areas. It supports crop and soil protection and greater peace of mind for people who live and work in the countryside.",
    media: {
      status: "available",
      youtubeId: "VpBuNGBXZSs",
      title: "NoFire — barreira de proteção contra incêndios",
      description:
        "Registro audiovisual da aplicação do NoFire como barreira de proteção em área agrícola.",
      credit: "Imagens e edição: CMCdigital",
    },
  },
];

export const INNOVATION_ECOSYSTEM = {
  origin: "Tecnologia desenvolvida na Universidade Federal de Pernambuco (UFPE)",
  incubation: "Incubação no ecossistema da UFPE e na IncubaScience/CETENE",
  supporters: ["SECTI Pernambuco", "FACEPE", "Frontier Tech Hub"],
} as const;

export const APPROVED_FIELD_RECORDS = FIELD_RECORDS;
