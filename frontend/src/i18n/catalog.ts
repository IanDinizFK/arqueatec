import type { Locale } from "./locales";
import type { MessageCatalog } from "./messages";
import ptBR from "./catalogos/pt-BR";
import en from "./catalogos/en";
import esES from "./catalogos/es-ES";

export const MESSAGE_CATALOG: MessageCatalog = {
  "pt-BR": ptBR,
  en,
  "es-ES": esES,
};

export function getMessages(locale: Locale) {
  return MESSAGE_CATALOG[locale];
}
