import { render, screen } from "@testing-library/react";
import { feats } from "src/models/feats/feats.model";
import { describe, expect, test } from "vitest";
import { FeatCard } from "./feat-card.component.tsx";

const arcaneRecovery = feats
  .findAll({ cls: "wizard" })
  .find((f) => f.id === "wizard-arcane-recovery");
if (!arcaneRecovery) throw new Error("fixture missing: wizard-arcane-recovery");

describe("<FeatCard />", () => {
  test("the card is an article labeled by the feat name only (badge is decorative)", () => {
    render(<FeatCard feat={arcaneRecovery} />);

    screen.getByRole("article", { name: "Arcane Recovery" });
    screen.getByRole("heading", { name: "Arcane Recovery", level: 3 });
    // decorative badge: alt="" keeps it out of the accessibility tree
    expect(screen.queryByRole("img")).toBeNull();
  });

  test("shows the visible facts: class badge, source and description", () => {
    render(<FeatCard feat={arcaneRecovery} />);

    // presentational images: the class badge, the background painting and its cutout
    const sources = screen
      .getAllByRole("presentation", { hidden: true })
      .map((img) => img.getAttribute("src"));
    expect(sources).toContain("/icons/class-wizard.png");
    expect(sources).toContain("/art/wizard-arcane-recovery.overlay.webp");
    screen.getByText("Wizard Level 1");
    screen.getByText(arcaneRecovery.description.slice(0, 20), { exact: false });
  });
});
