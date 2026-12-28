import { fireEvent, screen } from "@testing-library/react";
import { renderAt } from "src/app/app.fixture";
import { brunhilde } from "src/characters/character.fixture";
import { characterStorage } from "src/services/character.storage";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import {
  button,
  checkbox,
  click,
  completeRequired,
  nameCharacter,
  nameField,
  next,
  pickClass,
  selectFighterWeapons,
} from "./character-builder-page.fixture.tsx";

beforeEach(() => localStorage.clear());
afterEach(() => vi.restoreAllMocks());

describe("<CharacterBuilderPage />", () => {
  describe("build deck{}", () => {
    test("the last step asks for a name, and saves it trimmed", () => {
      renderAt("/new");
      pickClass("Fighter");
      next();

      screen.getByText("Weapon Mastery: choose 3 more.");

      selectFighterWeapons();

      screen.getByText("Enter a character name.");

      nameCharacter("   ");

      expect(button("Build deck").disabled).toBe(true);

      nameCharacter("  Ada  ");

      screen.getByText("Every card is chosen.");

      click("Build deck");

      expect(characterStorage.list()).toEqual([
        {
          id: expect.any(String),
          name: "Ada",
          cls: "fighter",
          level: 1,
          picks: { weapons: ["longsword", "shortbow", "dagger"] },
        },
      ]);
      screen.getByRole("heading", { name: "Ada" });
    });

    test("submitting the form builds the deck, with the optional weapons left out", () => {
      renderAt("/new");
      pickClass("Monk");
      next();
      nameCharacter("Kwai");
      fireEvent.submit(screen.getByRole("form", { name: "Builder actions" }));

      expect(characterStorage.list()[0]?.name).toBe("Kwai");
    });

    test("a class with spells and Weapon Mastery builds once both hands are chosen", () => {
      renderAt("/new");
      pickClass("Paladin");
      next();
      completeRequired({ cls: "paladin", kind: "spell" });
      next();
      completeRequired({ cls: "paladin", kind: "weapon" });
      nameCharacter("Oath");
      click("Build deck");

      expect(characterStorage.list()).toEqual([
        {
          id: expect.any(String),
          name: "Oath",
          cls: "paladin",
          level: 1,
          picks: {
            prepared: [expect.any(String), expect.any(String)],
            weapons: ["club", "dagger"],
          },
        },
      ]);
    });
  });

  describe("persistence{}", () => {
    test("editing starts from the saved character, and keeps its id and play state", () => {
      characterStorage.save(brunhilde());
      characterStorage.setSpent({ id: "f1", spent: ["resource-fighter-second-wind-short-rest-0"] });
      const memory = renderAt("/character/f1");
      fireEvent.click(screen.getByRole("link", { name: "Edit" }));

      expect(memory.history.slice(-1)).toEqual(["/character/f1/edit"]);
      screen.getByRole("heading", { name: "Edit character" });
      expect(button(/^Fighter/).getAttribute("aria-pressed")).toBe("true");

      next();

      expect(checkbox("Longsword").checked).toBe(true);
      expect(nameField().value).toBe("Brünhilde");

      nameCharacter("Renamed");
      click("Build deck");

      expect(characterStorage.list()).toEqual([
        {
          id: "f1",
          name: "Renamed",
          cls: "fighter",
          level: 1,
          picks: { weapons: ["longsword", "shortbow", "dagger"] },
        },
      ]);
      expect(characterStorage.spent("f1")).toEqual(["resource-fighter-second-wind-short-rest-0"]);
    });

    [
      { label: "a new character", path: "/new" },
      { label: "an existing character", path: "/character/f1/edit" },
    ].forEach(({ label, path }) =>
      test(`Cancel on ${label} saves nothing`, () => {
        characterStorage.save(brunhilde());
        characterStorage.setSpent({
          id: "f1",
          spent: ["resource-fighter-second-wind-short-rest-0"],
        });
        renderAt(path);
        pickClass("Monk");
        next();
        fireEvent.click(checkbox("Dagger"));
        nameCharacter("Discard me");
        fireEvent.click(screen.getByRole("link", { name: "Cancel" }));

        expect(characterStorage.list()).toEqual([brunhilde()]);
        expect(characterStorage.spent("f1")).toEqual(["resource-fighter-second-wind-short-rest-0"]);
      })
    );

    test("a failed save keeps the draft, and can be retried", () => {
      renderAt("/new");
      pickClass("Monk");
      next();
      fireEvent.click(checkbox("Dagger"));
      nameCharacter("Persistent");
      const write = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
        throw Error("quota");
      });
      click("Build deck");

      screen.getByRole("alert");
      expect(characterStorage.list()).toEqual([]);
      expect(nameField().value).toBe("Persistent");
      expect(checkbox("Dagger").checked).toBe(true);

      write.mockRestore();
      click("Build deck");

      expect(characterStorage.list()).toEqual([
        {
          id: expect.any(String),
          name: "Persistent",
          cls: "monk",
          level: 1,
          picks: { weapons: ["dagger"] },
        },
      ]);
    });

    test("editing an unknown character says so, and doesn't start a new one", () => {
      renderAt("/character/missing/edit");

      screen.getByRole("heading", { name: "Character not found" });
      screen.getByRole("link", { name: "Back to your characters" });
      expect(screen.queryByRole("button", { name: "Build deck" })).toBeNull();
      expect(characterStorage.list()).toEqual([]);
    });
  });
});
