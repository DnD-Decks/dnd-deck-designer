import { fireEvent, screen, waitForElementToBeRemoved, within } from "@testing-library/react";
import { renderAt } from "src/app/app.fixture";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { seedBrunhildeOnGrid, showCarousel } from "./character-page.fixture.tsx";

beforeEach(seedBrunhildeOnGrid);

describe("<CharacterPage />", () => {
  test("shows the saved character's name, class and picked cards in the main landmark", () => {
    renderAt("/character/f1");

    const main = within(screen.getByRole("main"));
    main.getByRole("heading", { name: "Brünhilde", level: 2 });
    main.getByText("Level 1 Fighter");
    main.getByRole("heading", { name: "Shortbow", level: 3 });
  });

  test("one row per section, in table order", () => {
    renderAt("/character/f1");

    const headings = screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent);
    expect(headings).toEqual(["Brünhilde", "Resources", "Actions", "Weapons", "Features"]);
  });

  test("each copy of a resource is its own card, named by the rest that brings it back", () => {
    renderAt("/character/f1");

    const resources = within(screen.getByRole("region", { name: "Resources" }));
    expect(
      resources.getAllByRole("article").map((card) => card.getAttribute("aria-label"))
    ).toEqual(["Second Wind (Short Rest)", "Second Wind (Long Rest)"]);
  });

  test("a tapped card lifts into the spotlight, and the arrows step to its next copy", () => {
    renderAt("/character/f1");
    fireEvent.click(screen.getByRole("button", { name: "Zoom Second Wind (Short Rest)" }));

    screen.getByRole("button", { name: "Next card: Second Wind (Long Rest)" });

    fireEvent.keyDown(screen.getByRole("dialog"), { key: "ArrowRight" });

    screen.getByRole("dialog", { name: "Second Wind (Long Rest)" });
    screen.getByRole("button", { name: "Previous card: Second Wind (Short Rest)" });
  });

  test("putting a copy back returns focus to that copy", async () => {
    renderAt("/character/f1");
    const first = screen.getByRole("button", { name: "Zoom Second Wind (Short Rest)" });
    fireEvent.click(first);
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });

    await waitForElementToBeRemoved(() => screen.queryByRole("dialog"), { timeout: 3000 });

    await vi.waitFor(() => expect(document.activeElement).toBe(first));
  });

  test("an unknown id says so and links home", () => {
    renderAt("/character/nobody");

    screen.getByRole("heading", { name: "Character not found", level: 2 });
    screen.getByRole("link", { name: "Back to your characters" });
  });

  test("the play view opens on the carousel", () => {
    // no stored preference — the carousel is the default, not a choice
    localStorage.removeItem("dnd-deck-designer:view-mode");
    renderAt("/character/f1");

    screen.getByRole("region", { name: "Brünhilde's cards" });
    expect(screen.queryByRole("region", { name: "Resources" })).toBeNull();
    expect(screen.getByRole("button", { name: "Carousel" }).getAttribute("aria-pressed")).toBe(
      "true"
    );
  });

  test("the toggle switches between the carousel and the grid", () => {
    showCarousel();
    renderAt("/character/f1");

    fireEvent.click(screen.getByRole("button", { name: "Grid" }));

    screen.getByRole("region", { name: "Resources" });
    expect(screen.queryByRole("region", { name: "Brünhilde's cards" })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Carousel" }));

    screen.getByRole("region", { name: "Brünhilde's cards" });
    expect(screen.queryByRole("region", { name: "Resources" })).toBeNull();
  });
});
