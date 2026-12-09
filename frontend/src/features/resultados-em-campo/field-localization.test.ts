import { describe, expect, it } from "vitest";
import { getMessages } from "../../i18n/catalog";
import { getLocalizedFieldEcosystem, getLocalizedFieldRecords } from "./field-localization";

describe("localização dos resultados em campo", () => {
  it("aplica o texto editorial traduzido ao registro", () => {
    const base = getMessages("es-ES");
    const messages = { ...base, content: { ...base.content, "field.record.ecif-cbmpb-patos.title": "NOFIRE probado con los bomberos de Paraíba" } };
    expect(getLocalizedFieldRecords(messages)[0]?.title).toBe("NOFIRE probado con los bomberos de Paraíba");
  });

  it.each(["en", "es-ES"] as const)("traduz todo o conteúdo editorial para %s", (locale) => {
    const messages = getMessages(locale);
    const [protocolRecord, applicationRecord] = getLocalizedFieldRecords(messages);
    const ecosystem = getLocalizedFieldEcosystem(messages);

    expect(messages.content["field.heroEyebrow"]).toBeTruthy();
    expect(messages.content["field.cta.title"]).toBeTruthy();
    expect(messages.content["field.fallback.title"]).toBeTruthy();
    expect(messages.field.localized.mediaConsent).not.toBe("O player do YouTube só é carregado após sua ação.");
    expect(protocolRecord?.title).not.toBe("NOFIRE testado com o Corpo de Bombeiros Militar da Paraíba");
    expect(protocolRecord?.activity).toBeTruthy();
    expect(protocolRecord?.facts?.every((fact) => fact.label.length > 0)).toBe(true);
    expect(protocolRecord?.media.description).toBeTruthy();
    expect(applicationRecord?.title).not.toBe("Uma barreira para ajudar a conter o avanço do fogo");
    expect(applicationRecord?.interpretationNote).toBeTruthy();
    expect(applicationRecord?.media.credit).toBeTruthy();
    expect(ecosystem.origin).not.toBe("Tecnologia desenvolvida na Universidade Federal de Pernambuco (UFPE)");
    expect(ecosystem.supporters).toHaveLength(3);
  });
});
