import { screen } from "@testing-library/react";
import { renderAt } from "src/app/app.fixture";
import {
  button,
  checkbox,
  chooseOption,
  click,
  clickAll,
  nameCharacter,
  next,
  pickClass,
  selectFighterWeapons,
} from "src/characters/character-builder-page.fixture";
import { brunhilde } from "src/characters/character.fixture";
import { characterStorage } from "src/services/character.storage";
import { beforeEach, describe, expect, test } from "vitest";

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem("dnd-deck-designer:view-mode", "grid");
});

describe("<CharacterBuilderPage />", () => {
  describe("subclass{}", () => {
    test("a level-3 Fighter can be a Battle Master, once three maneuvers are chosen", () => {
      renderAt("/new");
      pickClass("Fighter");

      expect(screen.queryByRole("combobox", { name: "Subclass" })).toBeNull();

      chooseOption({ name: "Character level", value: "3" });

      expect(screen.getByRole<HTMLSelectElement>("combobox", { name: "Subclass" }).value).toBe(
        "champion"
      );

      chooseOption({ name: "Subclass", value: "battle-master" });
      next();

      expect(button("Next").disabled).toBe(true);
      screen.getByRole("group", { name: "Maneuvers" });

      clickAll(["Precision Attack", "Riposte", "Trip Attack"]);

      expect(checkbox("Parry").disabled).toBe(true);

      next();
      selectFighterWeapons();
      nameCharacter("Battle Tactician");
      click("Build deck");
      const saved = characterStorage.list()[0];

      expect(saved?.subclass).toBe("battle-master");
      expect(saved?.picks.maneuvers).toEqual([
        "fighter-precision-attack",
        "fighter-riposte",
        "fighter-trip-attack",
      ]);
      screen.getByText("Level 3 Fighter · Battle Master");
      expect(screen.getAllByRole("article", { name: "Superiority Die (Short Rest)" })).toHaveLength(
        4
      );
      screen.getByRole("article", { name: "Riposte" });
      expect(screen.queryByRole("article", { name: "Improved Critical" })).toBeNull();
    });

    test("a Fighter saved without a subclass opens as Champion, and switching back to it drops the maneuvers", () => {
      const hero = { ...brunhilde(), level: 3 as const };
      characterStorage.save(hero);
      renderAt("/character/f1/edit");

      expect(screen.getByRole<HTMLSelectElement>("combobox", { name: "Subclass" }).value).toBe(
        "champion"
      );

      chooseOption({ name: "Subclass", value: "battle-master" });
      next();
      clickAll(["Parry", "Rally", "Lunging Attack"]);
      click("Back");
      chooseOption({ name: "Subclass", value: "champion" });
      next();

      expect(checkbox("Longsword").checked).toBe(true);

      click("Build deck");

      expect(characterStorage.get("f1")?.picks.maneuvers).toBeUndefined();
      screen.getByRole("article", { name: "Improved Critical" });
      expect(screen.queryByRole("article", { name: "Superiority Die (Short Rest)" })).toBeNull();
    });

    test("lowering the level hides the subclass, and raising it again brings it back", () => {
      characterStorage.save({ ...brunhilde(), level: 3, subclass: "battle-master" });
      renderAt("/character/f1/edit");
      chooseOption({ name: "Character level", value: "2" });

      expect(screen.queryByRole("combobox", { name: "Subclass" })).toBeNull();

      chooseOption({ name: "Character level", value: "3" });

      expect(screen.getByRole<HTMLSelectElement>("combobox", { name: "Subclass" }).value).toBe(
        "battle-master"
      );

      chooseOption({ name: "Character level", value: "2" });
      next();
      click("Build deck");

      expect(characterStorage.get("f1")).toEqual({ ...brunhilde(), level: 2 });
    });
  });
});
