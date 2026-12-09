import { describe, it, expect } from "vitest";
import {
  CONTACT_CHANNELS,
  CONTACT_GUIDANCE_ITEMS,
  PRIVACY_STATEMENT,
} from "./contact-channels";
import { CONTACT_INFO } from "../../config/navigation";

describe("contact-channels data catalog", () => {
  it("deve conter exatamente os 3 canais oficiais confirmados (AC-002)", () => {
    expect(CONTACT_CHANNELS).toHaveLength(3);
    const ids = CONTACT_CHANNELS.map((c) => c.id);
    expect(ids).toEqual(["email", "linkedin", "instagram"]);
  });

  it("deve garantir que os links coincidam com CONTACT_INFO (AC-002)", () => {
    const emailChannel = CONTACT_CHANNELS.find((c) => c.id === "email");
    const linkedinChannel = CONTACT_CHANNELS.find((c) => c.id === "linkedin");
    const instagramChannel = CONTACT_CHANNELS.find((c) => c.id === "instagram");

    expect(emailChannel?.href).toBe(`mailto:${CONTACT_INFO.email}`);
    expect(emailChannel?.value).toBe(CONTACT_INFO.email);
    expect(emailChannel?.isExternal).toBe(false);

    expect(linkedinChannel?.href).toBe(CONTACT_INFO.linkedin);
    expect(linkedinChannel?.isExternal).toBe(true);

    expect(instagramChannel?.href).toBe(CONTACT_INFO.instagram);
    expect(instagramChannel?.isExternal).toBe(true);
  });

  it("cada canal deve possuir rótulo acessível explícito (AC-003)", () => {
    CONTACT_CHANNELS.forEach((channel) => {
      expect(channel.accessibleLabel).toBeTruthy();
      expect(channel.actionLabel).toBeTruthy();
      expect(channel.description).toBeTruthy();
      expect(channel.highlights.length).toBeGreaterThan(0);
    });
  });

  it("deve informar finalidade, retenção e ausência de confirmação automática", () => {
    expect(PRIVACY_STATEMENT.title).toContain("finalidade definida");
    expect(PRIVACY_STATEMENT.description).toContain("responder à sua solicitação");
    expect(PRIVACY_STATEMENT.description).toContain("até 180 dias");
    expect(PRIVACY_STATEMENT.description).toContain("não envia confirmação automática por e-mail");
  });

  it("deve conter tópicos de orientação para agilidade no primeiro contato", () => {
    expect(CONTACT_GUIDANCE_ITEMS.length).toBeGreaterThanOrEqual(3);
    const topics = CONTACT_GUIDANCE_ITEMS.map((g) => g.topic);
    expect(topics).toContain("Região & Município");
    expect(topics).toContain("Cultura ou Biomassa");
  });
});
