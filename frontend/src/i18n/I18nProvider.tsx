import {
  useCallback,
  useEffect,
  useMemo,
  type ReactNode,
} from "react";
import { useLocation } from "react-router-dom";
import {
  DEFAULT_LOCALE,
  getLocaleFromPathname,
  type Locale,
} from "./locales";
import { getMessages } from "./catalog";
import {
  resolveMessage,
  type Messages,
  type TranslationKey,
} from "./messages";
import { I18nContext } from "./I18nContext";

export interface I18nContextValue {
  readonly locale: Locale;
  readonly messages: Messages;
  readonly t: (key: TranslationKey, values?: Readonly<Record<string, string | number>>) => string;
  readonly formatNumber: (value: number, options?: Intl.NumberFormatOptions) => string;
  readonly formatDate: (value: Date | string | number, options?: Intl.DateTimeFormatOptions) => string;
  readonly formatCurrency: (value: number, currency?: string) => string;
}

interface I18nProviderProps {
  readonly children: ReactNode;
  readonly locale?: Locale;
}

function interpolate(template: string, values?: Readonly<Record<string, string | number>>): string {
  if (!values) return template;
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    Object.prototype.hasOwnProperty.call(values, key) ? String(values[key]) : match,
  );
}

export function I18nProvider({ children, locale: forcedLocale }: I18nProviderProps) {
  const location = useLocation();
  const locale = forcedLocale ?? getLocaleFromPathname(location.pathname) ?? DEFAULT_LOCALE;
  const messages = useMemo(() => getMessages(locale), [locale]);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const t = useCallback(
    (key: TranslationKey, values?: Readonly<Record<string, string | number>>) =>
      interpolate(resolveMessage(messages, key), values),
    [messages],
  );

  const formatNumber = useCallback(
    (value: number, options?: Intl.NumberFormatOptions) =>
      new Intl.NumberFormat(locale, options).format(value),
    [locale],
  );

  const formatDate = useCallback(
    (value: Date | string | number, options?: Intl.DateTimeFormatOptions) =>
      new Intl.DateTimeFormat(locale, options).format(new Date(value)),
    [locale],
  );

  const formatCurrency = useCallback(
    (value: number, currency = "BRL") =>
      new Intl.NumberFormat(locale, { style: "currency", currency }).format(value),
    [locale],
  );

  const value = useMemo<I18nContextValue>(
    () => ({ locale, messages, t, formatNumber, formatDate, formatCurrency }),
    [locale, messages, t, formatNumber, formatDate, formatCurrency],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}
