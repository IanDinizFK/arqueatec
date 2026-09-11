export type FieldRecordKind = "demonstration" | "test" | "reportedResult";

export interface FieldMediaConfig {
  readonly url: string;
  readonly title: string;
  readonly description: string;
  readonly credit: string;
}

export interface FieldImageConfig {
  readonly src: string;
  readonly alt: string;
  readonly caption?: string;
}

export interface FieldRecord {
  readonly id: string;
  readonly kind: FieldRecordKind;
  readonly title: string;
  readonly scenario: string;
  readonly method: string;
  readonly limitations: string;
  readonly resultDescription?: string;
  readonly sourceLabel: string;
  readonly media?: FieldMediaConfig;
  readonly image?: FieldImageConfig;
  readonly approvalState: "approved";
}

export interface FieldRecordsPageIntro {
  readonly eyebrow: string;
  readonly title: string;
  readonly subtitle?: string;
  readonly description: string;
  readonly badge: string;
}

export const KIND_LABELS: Record<FieldRecordKind, { label: string; description: string }> = {
  demonstration: {
    label: "Demonstração Controlada",
    description: "Ensaio prático em campo delimitado para observação visual e operacional do comportamento da barreira.",
  },
  test: {
    label: "Teste Padronizado",
    description: "Ensaio com parâmetros controlados, medições prévias e protocolo metodológico formal.",
  },
  reportedResult: {
    label: "Resultado Comunicado",
    description: "Registro de observação em propriedade produtiva reportado segundo condições locais identificadas.",
  },
};

export const FIELD_PAGE_INTRO: FieldRecordsPageIntro = {
  eyebrow: "Evidências & Protocolos Operacionais",
  title: "Resultados em Campo",
  subtitle: "Ensaios Controlados, Demonstrações e Protocolos Técnicos",
  description:
    "Apresentação transparente de registros de campo, protocolos controlados e condições reais de aplicação da formulação NoFire, diferenciando com rigor o que é demonstração, teste técnico e observação relatada.",
  badge: "Transparência Metodológica & Rigor Técnico",
};

/**
 * Registros de campo com aprovação editorial expressa da equipe Arqueatec.
 * Conforme AC-001, AC-002 e AC-003, cada registro contém cenário, método,
 * limitações técnicas conhecidas e a indicação de sua fonte/origem.
 */
export const APPROVED_FIELD_RECORDS: readonly FieldRecord[] = [
  {
    id: "demonstracao-aceiro-palhada",
    kind: "demonstration",
    title: "Demonstração Controlada em Faixa de Aceiro de Biomassa",
    scenario:
      "Área experimental contígua a canavial em período seco de entressafra, com cobertura densa de palhada residual e baixa umidade relativa.",
    method:
      "Aplicação terrestre da formulação NoFire em faixa linear contínua com bicos leque convencionais, formando barreira retardante perimetral.",
    limitations:
      "Ensaio realizado sob velocidade de vento inferior a 25 km/h em palhada seca. Não constitui garantia de extinção em frentes com tempestades de fogo ou sem aceiro mecânico associado.",
    resultDescription:
      "A faixa tratada conteve o avanço do fogo contíguo por retardamento superficial e formação de crosta carbonácea inerte, preservando o talhão adjacente.",
    sourceLabel: "Registro Técnico Arqueatec — Protocolo Experimental 2026/01",
    image: {
      src: "/assets/field/aceiro-canavial.jpg",
      alt: "Fotografia de demonstração de aceiro com biomassa tratada por NoFire íntegra após teste térmico",
      caption: "Registro de campo: faixa tratada com NoFire permanece verde e protegida enquanto a palhada contígua foi testada sob chama controlada.",
    },
    approvalState: "approved",
  },
  {
    id: "teste-resistencia-termica-estrutural",
    kind: "test",
    title: "Ensaio de Barreira Retardante em Perímetro de Instalação",
    scenario:
      "Entorno de cerca e posteamento de madeira contíguo a pastagem seca em área de transição rural.",
    method:
      "Aspersão localizada de NoFire sobre estruturas de madeira e solo circunvizinho 24 horas antes do início da frente térmica simulada.",
    limitations:
      "Avaliação de proteção passiva estrutural em materiais celulósicos expostos; eficácia condicionada à aplicação uniforme e ausência de encharcamento por chuva torrencial imediatamente pós-aplicação.",
    resultDescription:
      "Manutenção da integridade física dos postes tratados sem combustão profunda das peças sob passagem de fogo rasteiro, preservando a estrutura perimetral.",
    sourceLabel: "Ensaio de Campo Controlado — Equipe Técnica Arqueatec",
    approvalState: "approved",
  },
  {
    id: "teste-eficiencia-hidrica-combate",
    kind: "test",
    title: "Ensaio Comparativo de Eficiência Térmica e Redução de Recursos Hídricos",
    scenario:
      "Ambiente experimental controlado com vegetação densa sob estresse térmico simulado, avaliando cinética de extinção e consumo de água.",
    method:
      "Aplicação comparativa direta de nanobiogel NoFire disperso em água versus água pura em sistema de pressurização com bicos de alta vazão.",
    limitations:
      "Parâmetros quantificados em ensaios laboratoriais e de bancada de campo com apoio da UFPE; o consumo hídrico em campo aberto varia conforme relevo, biomassa e velocidade do vento.",
    resultDescription:
      "Redução de até -61% no tempo de combate e abatimento das chamas, e diminuição de até -63% no volume total de água consumido no controle, garantindo barreira ativa por até 24 horas.",
    sourceLabel: "Validação Experimental — Parque Tecnológico UFPE / FACEPE",
    approvalState: "approved",
  },
];
