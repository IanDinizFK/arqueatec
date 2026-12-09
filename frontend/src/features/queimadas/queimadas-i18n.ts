import { useI18n } from "../../i18n/useI18n";
import type { TranslationKey } from "../../i18n/messages";

type TranslationValues = Readonly<Record<string, string | number>>;

/**
 * Resolve textos adicionais da superfície de queimadas sem duplicar catálogos.
 * As chaves extras serão adicionadas ao catálogo central; enquanto isso,
 * cada chamada utiliza uma chave existente semanticamente próxima como fallback.
 */
export function useQueimadasI18n() {
  const { locale, messages, t, formatNumber, formatDate } = useI18n();
  const localized = messages.fires.localized as unknown as Readonly<Record<string, unknown>>;

  const interpolate = (template: string, values?: TranslationValues): string => {
    if (!values) return template;
    return template.replace(/\{(\w+)\}/g, (match, key: string) =>
      Object.prototype.hasOwnProperty.call(values, key) ? String(values[key]) : match,
    );
  };

  const qt = (key: string, fallback: TranslationKey, values?: TranslationValues): string => {
    const custom = localized[key];
    const template = typeof custom === "string" ? custom : t(fallback);
    return interpolate(template, values);
  };

  return { locale, messages, t, qt, formatNumber, formatDate };
}
