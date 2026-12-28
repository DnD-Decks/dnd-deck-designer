import { render, screen, within } from "@testing-library/react";
import { resources } from "src/models/resources/resources.model";
import { describe, expect, test, vi } from "vitest";
import { ResourceCard } from "./resource-card.component.tsx";

// no token is painted yet: pretend every painting exists, to see which one the card asks for
vi.mock("src/cards/card-art.manifest", () => ({
  art: { painting: (assetId: string) => `/art/${assetId}.webp` },
}));

const secondWind = resources.get({ id: "fighter-second-wind" });
const wizardMana = resources.get({ id: "wizard-mana" });

describe("<ResourceCard />", () => {
  test("the card is an article named by the resource and the rest, both shown on it", () => {
    render(<ResourceCard resource={secondWind} recharge="long-rest" />);

    const card = within(screen.getByRole("article", { name: "Second Wind (Long Rest)" }));
    card.getByRole("heading", { name: "Second Wind", level: 3 });
    card.getByText("Long Rest");
    expect(card.getByRole("img", { name: "Second Wind" }).getAttribute("src")).toBe(
      "/icons/resource-second-wind.webp"
    );
  });

  [
    {
      label: "a token paints resource-<id>",
      resource: secondWind,
      expected: "/art/resource-fighter-second-wind.webp",
    },
    {
      label: "every mana token shares one painting",
      resource: wizardMana,
      expected: "/art/resource-mana.webp",
    },
  ].forEach(({ label, resource, expected }) => {
    test(label, () => {
      render(<ResourceCard resource={resource} recharge="long-rest" />);

      // the painting and the rest icon are both presentational: the header and footer name them
      const art = screen
        .getAllByRole("presentation", { hidden: true })
        .map((img) => img.getAttribute("src"))
        .filter((src) => src?.startsWith("/art/"));
      expect(art).toEqual([expected]);
    });
  });

  test("mana shows the gem with its level instead of an icon", () => {
    render(<ResourceCard resource={wizardMana} recharge="long-rest" />);

    screen.getByRole("img", { name: "Level 1 mana" });
  });
});
