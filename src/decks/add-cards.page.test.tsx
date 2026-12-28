import { fireEvent, screen, within } from "@testing-library/react";
import { renderAt } from "src/app/app.fixture";
import { brunhilde } from "src/characters/character.fixture";
import { characterStorage } from "src/services/character.storage";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

beforeEach(() => {
  localStorage.clear();
  characterStorage.save(brunhilde());
});
afterEach(() => vi.restoreAllMocks());

const last = (memory: ReturnType<typeof renderAt>) => memory.history.slice(-1);

describe("<AddCardsPage />", () => {
  test("opens on the character's class, and is named after the character", () => {
    renderAt("/character/f1/add");

    screen.getByRole("heading", { name: "Add cards to Brünhilde" });
    screen.getByRole("main", { name: "Add cards to Brünhilde" });
    screen.getByRole("region", { name: "Fighter cards" });
  });

  test("an unknown character goes home", () => {
    const memory = renderAt("/character/nobody/add/wizard");

    expect(last(memory)).toEqual(["/"]);
  });

  test("an unknown class falls back to the character's", () => {
    renderAt("/character/f1/add/not-a-class");

    screen.getByRole("region", { name: "Fighter cards" });
  });

  test("tapping the centred card selects it, and the count appears until it is tapped again", () => {
    renderAt("/character/f1/add");

    expect(screen.queryByRole("button", { name: /add to brünhilde/i })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Go to Greataxe" }));
    const card = screen.getByRole("button", { name: "Greataxe" });
    fireEvent.click(card);

    expect(card.getAttribute("aria-pressed")).toBe("true");
    screen.getByRole("button", { name: "Add to Brünhilde (1)" });

    fireEvent.click(card);

    expect(card.getAttribute("aria-pressed")).toBe("false");
    expect(screen.queryByRole("button", { name: /add to brünhilde/i })).toBeNull();
  });

  test("a card already in the deck is marked and not selectable", () => {
    renderAt("/character/f1/add");

    fireEvent.click(screen.getByRole("button", { name: "Go to Second Wind (Short Rest)" }));

    // Brünhilde already owns Second Wind: it carries the "In deck" mark and no tap button
    const slide = screen.getByRole("group", { name: /Second Wind \(Short Rest\)/ });
    within(slide).getByText("In deck");
    expect(within(slide).queryByRole("button", { name: "Second Wind (Short Rest)" })).toBeNull();
    expect(screen.queryByRole("button", { name: /Add to Brünhilde/ })).toBeNull();
  });

  test("the selection survives switching class, and confirm saves every pick", () => {
    const memory = renderAt("/character/f1/add");

    fireEvent.click(screen.getByRole("button", { name: "Go to Greataxe" }));
    fireEvent.click(screen.getByRole("button", { name: "Greataxe" }));
    fireEvent.click(screen.getByRole("button", { name: /cleric/i }));
    fireEvent.click(screen.getByRole("button", { name: "Go to Cure Wounds" }));
    fireEvent.click(screen.getByRole("button", { name: "Cure Wounds" }));

    fireEvent.click(screen.getByRole("button", { name: "Add to Brünhilde (2)" }));

    expect(last(memory)).toEqual(["/character/f1"]);
    expect(characterStorage.get("f1")?.picks.custom).toEqual([
      "weapon-greataxe",
      "spell-cure-wounds",
    ]);
    // the play view shows them — Cure Wounds landed in its natural section
    screen.getByRole("button", { name: "Go to Cure Wounds" });
  });

  test("confirming merges with the custom cards already picked", () => {
    characterStorage.save({
      ...brunhilde(),
      picks: { ...brunhilde().picks, custom: ["spell-cure-wounds"] },
    });
    renderAt("/character/f1/add");

    fireEvent.click(screen.getByRole("button", { name: "Go to Greataxe" }));
    fireEvent.click(screen.getByRole("button", { name: "Greataxe" }));
    fireEvent.click(screen.getByRole("button", { name: "Add to Brünhilde (1)" }));

    expect(characterStorage.get("f1")?.picks.custom).toEqual([
      "spell-cure-wounds",
      "weapon-greataxe",
    ]);
  });

  test("a failed save stays on the picker with the selection, and says so", () => {
    vi.spyOn(characterStorage, "save").mockReturnValue(false);
    const memory = renderAt("/character/f1/add");

    fireEvent.click(screen.getByRole("button", { name: "Go to Greataxe" }));
    const card = screen.getByRole("button", { name: "Greataxe" });
    fireEvent.click(card);

    fireEvent.click(screen.getByRole("button", { name: "Add to Brünhilde (1)" }));

    expect(screen.getByRole("alert").textContent).toBe(
      "Couldn't save. Check your browser storage and try again."
    );
    expect(card.getAttribute("aria-pressed")).toBe("true");
    screen.getByRole("button", { name: "Add to Brünhilde (1)" });
    expect(last(memory)).toEqual(["/character/f1/add/fighter"]);
  });

  test("Cancel returns to the character without saving anything", () => {
    const memory = renderAt("/character/f1/add");

    fireEvent.click(screen.getByRole("button", { name: "Go to Greataxe" }));
    fireEvent.click(screen.getByRole("button", { name: "Greataxe" }));
    fireEvent.click(screen.getByRole("link", { name: "Cancel" }));

    expect(last(memory)).toEqual(["/character/f1"]);
    expect(characterStorage.get("f1")?.picks.custom).toBeUndefined();
  });
});
