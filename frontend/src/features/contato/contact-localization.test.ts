import { describe, expect, it } from "vitest";
import { getMessages } from "../../i18n/catalog";
import { getLocalizedContactChannels, getLocalizedContactGuidance } from "./contact-localization";

describe("localização dos dados de contato", () => {
  it("substitui o conteúdo editorial dos canais no locale estrangeiro", () => {
    const base = getMessages("en");
    const messages = { ...base, content: { ...base.content, "contact.channel.email.title": "Corporate and technical email" } };
    expect(getLocalizedContactChannels(messages)[0]?.title).toBe("Corporate and technical email");
  });

  it("mantém o fallback PT-BR quando a chave editorial ainda não existe", () => {
    const messages = getMessages("pt-BR");
    expect(getLocalizedContactGuidance(messages)[0]?.topic).toBe("Região & Município");
  });
});
