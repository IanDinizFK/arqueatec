import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, it, expect } from "vitest";
import Footer from "./Footer";
import { MAIN_NAVIGATION_ITEMS, CONTACT_INFO } from "../config/navigation";

describe("Footer component", () => {
  it("deve renderizar os links rápidos baseados na configuração centralizada", () => {
    render(
      <MemoryRouter>
        <Footer />
      </MemoryRouter>
    );

    const nav = screen.getByRole("navigation", {
      name: /links rápidos do rodapé/i,
    });
    expect(nav).toBeInTheDocument();

    for (const item of MAIN_NAVIGATION_ITEMS) {
      expect(screen.getByRole("link", { name: item.label })).toBeInTheDocument();
    }
  });

  it("deve incluir canais de contato externos com rel='noreferrer' e target='_blank'", () => {
    render(
      <MemoryRouter>
        <Footer />
      </MemoryRouter>
    );

    const linkedinLink = screen.getByRole("link", {
      name: /perfil da arqueatec no linkedin/i,
    });
    expect(linkedinLink).toHaveAttribute("href", CONTACT_INFO.linkedin);
    expect(linkedinLink).toHaveAttribute("target", "_blank");
    expect(linkedinLink).toHaveAttribute("rel", "noreferrer");

    const instagramLink = screen.getByRole("link", {
      name: /perfil da arqueatec no instagram/i,
    });
    expect(instagramLink).toHaveAttribute("href", CONTACT_INFO.instagram);
    expect(instagramLink).toHaveAttribute("target", "_blank");
    expect(instagramLink).toHaveAttribute("rel", "noreferrer");

    const emailLinks = screen.getAllByRole("link", {
      name: new RegExp(CONTACT_INFO.email, "i"),
    });
    expect(emailLinks.length).toBeGreaterThanOrEqual(1);
    for (const link of emailLinks) {
      expect(link).toHaveAttribute("href", `mailto:${CONTACT_INFO.email}`);
    }
  });

  it("deve exibir direitos autorais com ano atual", () => {
    render(
      <MemoryRouter>
        <Footer />
      </MemoryRouter>
    );

    const currentYear = new Date().getFullYear();
    expect(
      screen.getByText(new RegExp(`${currentYear} ArqueaTec`, "i"))
    ).toBeInTheDocument();
  });
});
