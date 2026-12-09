export const SUPPORTED_LOCALES = ["pt-BR", "en", "es-ES"] as const;

export type Locale = (typeof SUPPORTED_LOCALES)[number];

export type LocalePrefix = "" | "en" | "es";

export const DEFAULT_LOCALE: Locale = "pt-BR";

export const LOCALE_PREFIX: Readonly<Record<Locale, LocalePrefix>> = {
  "pt-BR": "",
  en: "en",
  "es-ES": "es",
};

export const LOCALE_NAMES: Readonly<Record<Locale, string>> = {
  "pt-BR": "Português (Brasil)",
  en: "English",
  "es-ES": "Español (España)",
};

export type PublicRouteId =
  | "home"
  | "homeAlias"
  | "about"
  | "technology"
  | "field"
  | "fires"
  | "contact"
  | "news";

interface RouteDefinition {
  readonly id: PublicRouteId;
  readonly paths: Readonly<Record<Locale, string>>;
}

export const PUBLIC_ROUTES: readonly RouteDefinition[] = [
  { id: "home", paths: { "pt-BR": "/", en: "/en", "es-ES": "/es" } },
  { id: "homeAlias", paths: { "pt-BR": "/home", en: "/en/home", "es-ES": "/es/home" } },
  {
    id: "about",
    paths: { "pt-BR": "/quem-somos", en: "/en/quem-somos", "es-ES": "/es/quem-somos" },
  },
  {
    id: "technology",
    paths: {
      "pt-BR": "/tecnologia-exclusiva",
      en: "/en/tecnologia-exclusiva",
      "es-ES": "/es/tecnologia-exclusiva",
    },
  },
  {
    id: "field",
    paths: {
      "pt-BR": "/resultados-em-campo",
      en: "/en/resultados-em-campo",
      "es-ES": "/es/resultados-em-campo",
    },
  },
  {
    id: "fires",
    paths: { "pt-BR": "/queimadas", en: "/en/queimadas", "es-ES": "/es/queimadas" },
  },
  {
    id: "contact",
    paths: {
      "pt-BR": "/fale-com-a-arqueatec",
      en: "/en/fale-com-a-arqueatec",
      "es-ES": "/es/fale-com-a-arqueatec",
    },
  },
  { id: "news", paths: { "pt-BR": "/noticias", en: "/en/noticias", "es-ES": "/es/noticias" } },
] as const;

const localeByPrefix: Readonly<Record<string, Locale>> = {
  en: "en",
  es: "es-ES",
};

export function isLocale(value: string): value is Locale {
  return (SUPPORTED_LOCALES as readonly string[]).includes(value);
}

export function getLocaleFromPathname(pathname: string): Locale {
  const firstSegment = pathname.split("/").filter(Boolean)[0] ?? "";
  return localeByPrefix[firstSegment] ?? DEFAULT_LOCALE;
}

export function stripLocalePrefix(pathname: string): string {
  const normalized = pathname.startsWith("/") ? pathname : `/${pathname}`;
  const firstSegment = normalized.split("/").filter(Boolean)[0] ?? "";
  if (!(firstSegment in localeByPrefix)) return normalized || "/";
  const remainder = normalized.slice(`/${firstSegment}`.length);
  return remainder || "/";
}

function findRoute(pathname: string): { definition: RouteDefinition; suffix: string } | undefined {
  const withoutLocale = stripLocalePrefix(pathname);
  const definition = PUBLIC_ROUTES.find((candidate) => {
    const base = candidate.paths["pt-BR"];
    return withoutLocale === base || (candidate.id === "news" && withoutLocale.startsWith(`${base}/`));
  });

  if (!definition) return undefined;
  const base = definition.paths["pt-BR"];
  return {
    definition,
    suffix: withoutLocale.startsWith(`${base}/`) ? withoutLocale.slice(base.length) : "",
  };
}

export function getLocalizedPath(pathname: string, locale: Locale): string {
  const route = findRoute(pathname);
  if (!route) {
    const base = stripLocalePrefix(pathname);
    const prefix = LOCALE_PREFIX[locale] ? `/${LOCALE_PREFIX[locale]}` : "";
    return `${prefix}${base === "/" ? "" : base}` || "/";
  }

  const targetBase = route.definition.paths[locale];
  return `${targetBase}${route.suffix}`;
}

export function getRoutePath(locale: Locale, routeId: PublicRouteId): string {
  const route = PUBLIC_ROUTES.find((candidate) => candidate.id === routeId);
  return route?.paths[locale] ?? (locale === "pt-BR" ? "/" : `/${LOCALE_PREFIX[locale]}`);
}

export function getRouteId(pathname: string): PublicRouteId | undefined {
  return findRoute(pathname)?.definition.id;
}
