import { useContext } from "react";
import { I18nContext } from "./I18nContext";
import { getMessages } from "./catalog";
import { resolveMessage } from "./messages";

const fallbackMessages = getMessages("pt-BR");

const fallbackContext = {
  locale: "pt-BR" as const,
  messages: fallbackMessages,
  t: (key: Parameters<typeof resolveMessage>[1], values?: Readonly<Record<string, string | number>>) => {
    const template = resolveMessage(fallbackMessages, key);
    return values
      ? template.replace(/\{(\w+)\}/g, (match, name: string) =>
          Object.prototype.hasOwnProperty.call(values, name) ? String(values[name]) : match,
        )
      : template;
  },
  formatNumber: (value: number, options?: Intl.NumberFormatOptions) =>
    new Intl.NumberFormat("pt-BR", options).format(value),
  formatDate: (value: Date | string | number, options?: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat("pt-BR", options).format(new Date(value)),
  formatCurrency: (value: number, currency = "BRL") =>
    new Intl.NumberFormat("pt-BR", { style: "currency", currency }).format(value),
};

export function useI18n() {
  const value = useContext(I18nContext);
  return value ?? fallbackContext;
}
