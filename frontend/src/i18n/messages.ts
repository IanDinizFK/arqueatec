import type { Locale } from "./locales";

export type HomeBenefitMessageId =
  | "ben-biodegradavel"
  | "ben-barreira"
  | "ben-agua"
  | "ben-maquinario"
  | "ben-classe-a"
  | "ben-tropa";
export type HomeCertificationMessageId =
  | "cert-nbr-17044"
  | "cert-ecotox"
  | "cert-nbr-15088"
  | "cert-nbr-12648"
  | "cert-nbr-15411"
  | "cert-oecd-207"
  | "cert-oecd-214";
export type HomeHowItWorksMessageId = "01" | "02" | "03";
export type HomeTrustPillarMessageId = "protection" | "safeFormula" | "biodegradable" | "easyApplication" | "certified";
export type TechnologyBenefitMessageId = "inibicao-e-retardo" | "atoxico-biodegradavel" | "aderencia-e-estabilidade";
export type TechnologyApplicationMessageId = "protecao-lavouras" | "fronteiras-florestais" | "instalacoes-rurais";
export type TechnologyStepMessageId = "etapa-1-aplicacao" | "etapa-2-ativacao" | "etapa-3-isolamento";
export type AboutStoryMessageId = "origem-e-missao" | "pesquisa-e-inovacao" | "sustentabilidade-ativa";
export type AboutPillarMessageId = "pilar-ciencia" | "pilar-impacto" | "pilar-governanca";
export type TeamMemberMessageId = "jose-yago" | "severino-alves" | "fernando-montenegro" | "ilaria-martina" | "brenda-violane";

interface HomeBenefitMessage {
  readonly title: string;
  readonly description: string;
  readonly highlight: string;
}

interface HomeCertificationMessage {
  readonly badge: string;
  readonly description: string;
  readonly institution: string;
}

interface HomeHowItWorksMessage {
  readonly title: string;
  readonly description: string;
}

interface TechnologyItemMessage {
  readonly title: string;
  readonly description: string;
}

interface AboutMemberMessage {
  readonly role: string;
  readonly credentials: string;
  readonly bio: string;
  readonly alt: string;
}

/** Catálogo da interface compartilhada por todas as superfícies públicas. */
export interface Messages {
  /** Textos específicos das superfícies institucionais, indexados por chave estável. */
  readonly content: Readonly<Record<string, string>>;
  readonly common: {
    readonly skipToContent: string;
    readonly openMenu: string;
    readonly closeMenu: string;
    readonly home: string;
    readonly logoAlt: string;
    readonly chooseLanguage: string;
    readonly currentLanguage: string;
    readonly languageChanged: string;
    readonly loading: string;
    readonly retry: string;
    readonly close: string;
    readonly notFound: string;
    readonly back: string;
    readonly readMore: string;
    readonly readingTime: string;
  };
  readonly nav: {
    readonly home: string;
    readonly about: string;
    readonly technology: string;
    readonly field: string;
    readonly fires: string;
    readonly contact: string;
    readonly menuLabel: string;
    readonly mobileLabel: string;
  };
  readonly footer: {
    readonly tagline: string;
    readonly quickLinks: string;
    readonly quickLinksLabel: string;
    readonly connect: string;
    readonly linkedin: string;
    readonly instagram: string;
    readonly email: string;
    readonly rights: string;
  };
  readonly home: {
    readonly title: string;
    readonly description: string;
    readonly technologyAction: string;
    readonly contactAction: string;
    readonly credibilityEyebrow: string;
    readonly credibilityTitle: string;
    readonly credibilityDescription: string;
    readonly credibilityAction: string;
    readonly benefitsEyebrow: string;
    readonly benefitsTitle: string;
    readonly certificationsEyebrow: string;
    readonly certificationsTitle: string;
    readonly howItWorksEyebrow: string;
    readonly howItWorksTitle: string;
    readonly newsEyebrow: string;
    readonly newsTitle: string;
    readonly fieldEyebrow: string;
    readonly fieldTitle: string;
    readonly fieldAction: string;
    readonly connectionEyebrow: string;
    readonly connectionTitle: string;
    readonly connectionAction: string;
    readonly localized: {
      readonly heroChallengeTitle: string;
      readonly heroChallengeDescription: string;
      readonly heroImageAlt: string;
      readonly heroEfficiency: string;
      readonly heroScience: string;
      readonly heroAgainstFire: string;
      readonly benefitsDescription: string;
      readonly benefitsItems: Readonly<Record<HomeBenefitMessageId, HomeBenefitMessage>>;
      readonly certificationsDescription: string;
      readonly certificationItems: Readonly<Record<HomeCertificationMessageId, HomeCertificationMessage>>;
      readonly howItWorksDescription: string;
      readonly howItWorksAction: string;
      readonly howItWorksActionAria: string;
      readonly howItWorksItems: Readonly<Record<HomeHowItWorksMessageId, HomeHowItWorksMessage>>;
      readonly partnersPillLabel: string;
      readonly partnersTitle: string;
      readonly partnersDescription: string;
      readonly trustPillars: Readonly<Record<HomeTrustPillarMessageId, HomeHowItWorksMessage>>;
      readonly partnersNetworkLabel: string;
      readonly partnerFallback: string;
      readonly newsPillLabel: string;
      readonly newsPreviousAria: string;
      readonly newsNextAria: string;
      readonly newsReadMoreAria: string;
      readonly newsAllAction: string;
      readonly newsAllAria: string;
      readonly fieldActionAria: string;
      readonly connectionActionAria: string;
    };
  };
  readonly about: {
    readonly title: string;
    readonly description: string;
    readonly teamTitle: string;
    readonly teamDescription: string;
    readonly teamFallback: string;
    readonly contactAction: string;
    readonly technologyAction: string;
    readonly localized: {
      readonly heroSubtitle: string;
      readonly heroPillars: readonly [string, string, string];
      readonly storyBlocks: Readonly<Record<AboutStoryMessageId, HomeHowItWorksMessage>>;
      readonly pillars: Readonly<Record<AboutPillarMessageId, HomeHowItWorksMessage>>;
      readonly teamEyebrow: string;
      readonly teamTitle: string;
      readonly teamDescription: string;
      readonly teamFallbackTitle: string;
      readonly teamFallbackDescription: string;
      readonly teamFallbackBadge: string;
      readonly members: Readonly<Record<TeamMemberMessageId, AboutMemberMessage>>;
    };
  };
  readonly technology: {
    readonly title: string;
    readonly description: string;
    readonly benefitsTitle: string;
    readonly applicationsTitle: string;
    readonly howItWorksTitle: string;
    readonly action: string;
    readonly localized: {
      readonly heroSubtitle: string;
      readonly heroDescription: string;
      readonly heroBadge: string;
      readonly heroImageAlt: string;
      readonly heroPillars: readonly [string, string, string];
      readonly benefitsDescription: string;
      readonly benefits: Readonly<Record<TechnologyBenefitMessageId, TechnologyItemMessage>>;
      readonly applicationsDescription: string;
      readonly applications: Readonly<Record<TechnologyApplicationMessageId, TechnologyItemMessage>>;
      readonly howItWorksDescription: string;
      readonly steps: Readonly<Record<TechnologyStepMessageId, TechnologyItemMessage>>;
      readonly ctaTitle: string;
      readonly ctaDescription: string;
      readonly ctaResults: string;
      readonly ctaResultsAria: string;
      readonly ctaContact: string;
      readonly ctaContactAria: string;
    };
  };
  readonly field: {
    readonly title: string;
    readonly description: string;
    readonly recordsTitle: string;
    readonly action: string;
    readonly fallback: string;
    readonly videoAlt: string;
    readonly localized: {
      readonly recordsTitle: string;
      readonly recordsFallback: string;
      readonly recordKindFieldTest: string;
      readonly recordKindApplication: string;
      readonly interpretation: string;
      readonly mediaConsent: string;
      readonly mediaUnavailable: string;
      readonly mediaPlay: string;
      readonly mediaPlayAria: string;
    };
  };
  readonly contact: {
    readonly title: string;
    readonly description: string;
    readonly formTitle: string;
    readonly nameLabel: string;
    readonly namePlaceholder: string;
    readonly emailLabel: string;
    readonly emailPlaceholder: string;
    readonly messageLabel: string;
    readonly messagePlaceholder: string;
    readonly submit: string;
    readonly submitting: string;
    readonly success: string;
    readonly error: string;
    readonly required: string;
    readonly invalidEmail: string;
    readonly privacy: string;
    readonly channelsTitle: string;
    readonly backHome: string;
    readonly localized: {
      readonly heroPillars: readonly [string, string, string];
      readonly heroBadge: string;
      readonly channelsTitle: string;
      readonly channelsDescription: string;
      readonly formPrivacy: string;
      readonly notProvided: string;
      readonly honeypotLabel: string;
      readonly fieldName: string;
      readonly fieldSurname: string;
      readonly fieldLocation: string;
      readonly fieldEmail: string;
      readonly fieldPhone: string;
      readonly fieldRequester: string;
      readonly fieldReason: string;
      readonly fieldProduct: string;
      readonly fieldMessage: string;
      readonly fieldConsent: string;
      readonly placeholderName: string;
      readonly placeholderSurname: string;
      readonly placeholderLocation: string;
      readonly placeholderEmail: string;
      readonly placeholderPhone: string;
      readonly placeholderMessage: string;
      readonly submit: string;
      readonly submitting: string;
      readonly requiredName: string;
      readonly requiredSurname: string;
      readonly requiredEmail: string;
      readonly invalidEmail: string;
      readonly requiredPhone: string;
      readonly requiredRequester: string;
      readonly requiredConsent: string;
      readonly rateLimitError: string;
      readonly conflictError: string;
      readonly clientError: string;
      readonly genericError: string;
      readonly successTitle: string;
      readonly successDescription: string;
      readonly successProtocol: string;
      readonly successStatus: string;
      readonly successNextStep: string;
      readonly guidanceTitle: string;
      readonly guidanceDescription: string;
      readonly protocolTitle: string;
      readonly protocolDescription: string;
      readonly privacyBadge: string;
      readonly privacyTitle: string;
      readonly privacyDescription: string;
      readonly emailChannelTitle: string;
      readonly emailReturn: string;
      readonly emailCustomize: string;
      readonly emailOpen: string;
      readonly emailCopy: string;
      readonly emailCopied: string;
      readonly emailCopySuccess: string;
      readonly foundersTitle: string;
      readonly foundersDescription: string;
      readonly foundersGuarantees: string;
      readonly officialVerified: string;
    };
  };
  readonly news: {
    readonly notFoundTitle: string;
    readonly notFoundDescription: string;
    readonly backHome: string;
    readonly publishedOn: string;
    readonly readMore: string;
    readonly continueReading: string;
    readonly otherNews: string;
    readonly homeNews: string;
    readonly articleContext: string;
    readonly articleIntro: string;
    readonly contentInPortuguese: string;
    readonly loading: string;
    readonly loadError: string;
    readonly empty: string;
    readonly opensInNewTab: string;
    readonly localized: {
      readonly backToNews: string;
      readonly aboutPublication: string;
      readonly continueReading: string;
      readonly otherNews: string;
      readonly homeNews: string;
      readonly readMore: string;
      readonly readingTime: string;
    };
  };
  readonly fires: {
    readonly title: string;
    readonly loading: string;
    readonly error: string;
    readonly retry: string;
    readonly empty: string;
    readonly mapLabel: string;
    readonly mapLoading: string;
    readonly mapUnavailable: string;
    readonly legend: string;
    readonly filterMunicipality: string;
    readonly noData: string;
    readonly dataUpdated: string;
    readonly methodology: string;
    readonly reset: string;
    readonly localized: {
      readonly heroEyebrow: string;
      readonly heroPillars: readonly [string, string, string];
      readonly heroBadge: string;
      readonly publicSources: string;
      readonly heroDescription: string;
      readonly filtersLabel: string;
      readonly rollingWindow: string;
      readonly customPeriod: string;
      readonly state: string;
      readonly municipality: string;
      readonly allBrazil: string;
      readonly allMunicipalities: string;
      readonly selectStateFirst: string;
      readonly loadingStates: string;
      readonly loadingMunicipalities: string;
      readonly backToState: string;
      readonly backToBrazil: string;
      readonly startDate: string;
      readonly endDate: string;
      readonly applyPeriod: string;
      readonly invalidPeriod: string;
      readonly updating: string;
      readonly delayedData: string;
      readonly delayedDataDescription: string;
      readonly mapStatusLoading: string;
      readonly mapStatusUpdating: string;
      readonly mapStatusAvailable: string;
      readonly mapStatusTerritory: string;
      readonly mapRetry: string;
      readonly mapLoading: string;
      readonly mapDetails: string;
      readonly noSensorData: string;
      readonly chartMetricsAria: string;
      readonly chartMetricSelect: string;
      readonly chartToggleTable: string;
      readonly chartToggleChart: string;
      readonly chartNoData: string;
      readonly chartSummary: string;
      readonly chartDate: string;
      readonly chartValue: string;
      readonly chartUnit: string;
      readonly rankingAria: string;
      readonly rankingTitle: string;
      readonly rankingDescription: string;
      readonly rankingToggleTable: string;
      readonly rankingToggleChart: string;
      readonly rankingMunicipality: string;
      readonly rankingTotal: string;
      readonly rankingPercentage: string;
      readonly rankingFilter: string;
      readonly errorTemporary: string;
      readonly errorTemporaryDescription: string;
      readonly errorTerritoryNotFound: string;
      readonly errorNoData: string;
      readonly errorTooMuchData: string;
      readonly errorTooMuchDataDescription: string;
      readonly errorRateLimited: string;
      readonly errorRateLimitedDescription: string;
      readonly errorUnavailable: string;
      readonly loadingSkeleton: string;
      readonly legendLow: string;
      readonly legendModerate: string;
      readonly legendHigh: string;
      readonly legendCritical: string;
      readonly legendExtreme: string;
      readonly legendZero: string;
      readonly partialCoverageTitle: string;
      readonly partialCoverageDescription: string;
      readonly analyzedPeriod: string;
      readonly rollingPeriodSummary: string;
      readonly customPeriodSummary: string;
      readonly syncedUntil: string;
      readonly temporalWindow: string;
      readonly window24h: string;
      readonly window30d: string;
      readonly window90d: string;
      readonly window180d: string;
      readonly window365d: string;
      readonly rollingWindowAria: string;
      readonly filterErrTwoDates: string;
      readonly filterErrStartAfterEnd: string;
      readonly filterErrRange: string;
      readonly filterErrMaxDays: string;
      readonly filterPeriodHelp: string;
      readonly fireCountLabel: string;
      readonly fireCountUnits: string;
      readonly metricsAriaLabel: string;
      readonly cardDetectedFires: string;
      readonly cardVsPreviousWindow: string;
      readonly cardDailyAverage: string;
      readonly cardFiresPerDay: string;
      readonly cardFireRisk: string;
      readonly cardFireRiskTooltip: string;
      readonly unavailable: string;
      readonly validSamples: string;
      readonly noSamplesInArea: string;
      readonly cardBurnedHectares: string;
      readonly burnedAreaNoFullMonth: string;
      readonly burnedAreaPendingPublication: string;
      readonly burnedAreaTooltipDefault: string;
      readonly burnedAreaFonteDefault: string;
      readonly cardFrpAverage: string;
      readonly cardFiresWithFrp: string;
      readonly cardPrecipitationAverage: string;
      readonly meteorologicalMeasurements: string;
      readonly noStationsInPeriod: string;
      readonly cardDryDaysAverage: string;
      readonly estimatedDroughtInRegion: string;
      readonly daysSuffix: string;
      readonly trendAriaLabel: string;
      readonly trendTitle: string;
      readonly trendSubtitle: string;
      readonly trendToggleTableAria: string;
      readonly trendToggleChartAria: string;
      readonly trendSeriesFires: string;
      readonly trendTableAria: string;
      readonly trendHeaderFires: string;
      readonly paginationRowsPerPage: string;
      readonly envSamplingTitle: string;
      readonly envSamplingSubtitle: string;
      readonly envToggleTableAria: string;
      readonly envToggleChartAria: string;
      readonly envViewPanel: string;
      readonly metricFireRiskLabel: string;
      readonly metricFireRiskShort: string;
      readonly metricFireRiskUnit: string;
      readonly metricFireRiskDesc: string;
      readonly metricFrpLabel: string;
      readonly metricFrpDesc: string;
      readonly metricRainLabel: string;
      readonly metricRainShort: string;
      readonly metricRainDesc: string;
      readonly metricDryLabel: string;
      readonly metricDryShort: string;
      readonly metricDryUnit: string;
      readonly metricDryDesc: string;
      readonly validSamplesInWindow: string;
      readonly envTableParamHeader: string;
      readonly envTableObservedHeader: string;
      readonly envTableSamplesHeader: string;
      readonly rankingSubtitleDesc: string;
      readonly rankingToggleTableAria: string;
      readonly rankingToggleBarsAria: string;
      readonly rankingViewTableFull: string;
      readonly rankingViewTop10Bars: string;
      readonly rankingTableAria: string;
      readonly rankingItemAria: string;
      readonly mapOverview: string;
      readonly mapSelectedState: string;
      readonly mapSelectedMunicipality: string;
      readonly mapZoomCenter: string;
      readonly mapUpdateError: string;
      readonly mapGrouped: string;
      readonly mapSimplifiedView: string;
      readonly mapUnavailableDescription: string;
      readonly mapStateFallback: string;
      readonly mapBrazilFallback: string;
      readonly mapClusterTitle: string;
      readonly mapIndividualTitle: string;
      readonly mapMunicipalityCode: string;
      readonly mapQuantity: string;
      readonly mapCoordinates: string;
      readonly mapZoomArea: string;
      readonly mapSatellite: string;
      readonly mapDetection: string;
      readonly mapFilterMunicipality: string;
      readonly mapZoomIn: string;
      readonly mapZoomInAria: string;
      readonly mapZoomOut: string;
      readonly mapZoomOutAria: string;
      readonly mapResetView: string;
      readonly mapResetViewAria: string;
      readonly stateMarkerAria: string;
      readonly methodologyAriaLabel: string;
      readonly methodologySectionTitle: string;
      readonly methodologySectionSubtitle: string;
      readonly methodologySourcesHeading: string;
      readonly methodologySourcesLead: string;
      readonly methodologyInpeTitle: string;
      readonly methodologyInpeDesc: string;
      readonly methodologyMapbiomasTitle: string;
      readonly methodologyMapbiomasDesc: string;
      readonly methodologyIbgeTitle: string;
      readonly methodologyIbgeDesc: string;
      readonly methodologyMaplibreTitle: string;
      readonly methodologyMaplibreDesc: string;
      readonly methodologyPlatformTitle: string;
      readonly methodologyPlatformDesc: string;
      readonly methodologyDedupHeading: string;
      readonly methodologyDedupP1: string;
      readonly methodologyDedupP2: string;
      readonly methodologyLegalHeading: string;
      readonly methodologyLegalP1: string;
      readonly methodologyLegalP2: string;
    };
  };
  readonly notFound: {
    readonly title: string;
    readonly description: string;
    readonly backHome: string;
    readonly previous: string;
  };
}

export type MessageCatalog = Readonly<Record<Locale, Messages>>;

type MessageKey<T> = T extends string
  ? never
  : {
      [K in keyof T & string]: T[K] extends string
        ? K
        : `${K}.${MessageKey<T[K]>}`;
    }[keyof T & string];

export type TranslationKey = MessageKey<Messages>;

export function resolveMessage(messages: Messages, key: TranslationKey): string {
  const value: unknown = key.split(".").reduce<unknown>((current, segment) => {
    if (typeof current !== "object" || current === null) return undefined;
    return (current as Record<string, unknown>)[segment];
  }, messages);

  return typeof value === "string" ? value : key;
}
