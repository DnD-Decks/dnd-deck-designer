import { describe, expect, test } from "vitest";

import { classes } from "src/models/class/classes.model.ts";
import type { SpellLevel } from "./spells.model.ts";
import { spells } from "./spells.model.ts";

const LEVELS: SpellLevel[] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

describe("spells.list()", () => {
  test("no spell id repeats across the level files", () => {
    const ids = spells.list().map((s) => s.id);

    expect(ids).toEqual([...new Set(ids)]);
  });

  test("every spell has a name", () => {
    const unnamed = spells
      .list()
      .filter((s) => !s.name)
      .map((s) => s.id);

    expect(unnamed).toEqual([]);
  });
});

describe("spells.findAll()", () => {
  test("every class lists each spell under the spell's own level", () => {
    const misfiled = classes
      .list()
      .flatMap(({ id: cls }) =>
        LEVELS.flatMap((level) => spells.findAll({ cls, level }).filter((s) => s.level !== level))
      )
      .map((s) => s.id);

    expect(misfiled).toEqual([]);
  });

  (["bard", "cleric", "druid", "sorcerer", "warlock", "wizard"] as const).forEach((cls) => {
    test(`a ${cls} has cantrips and spells of every level`, () => {
      const missing = LEVELS.filter((level) => spells.findAll({ cls, level }).length === 0);

      expect(missing).toEqual([]);
    });
  });

  (["paladin", "ranger"] as const).forEach((cls) => {
    test(`a ${cls} has level-1 spells, no cantrips and nothing above level 5`, () => {
      const outOfReach = ([0, 6, 7, 8, 9] as const).flatMap((level) =>
        spells.findAll({ cls, level })
      );

      expect(outOfReach).toEqual([]);
      expect(spells.findAll({ cls, level: 1 })).not.toEqual([]);
    });
  });

  test("a martial class has no spell list", () => {
    expect(spells.findAll({ cls: "fighter", level: 1 })).toEqual([]);
  });

  test("only sorcerers and wizards learn Fireball", () => {
    const learners = classes
      .list()
      .filter(({ id: cls }) => spells.findAll({ cls, level: 3 }).some((s) => s.id === "fireball"))
      .map(({ id }) => id);

    expect(learners).toEqual(["sorcerer", "wizard"]);
  });
});

// values the SRD sync has to read out of the spell's prose
describe("spells.get()", () => {
  [
    { id: "fireball", damage: { dice: "8d6", type: ["fire"] }, save: "Dexterity" },
    { id: "melfs-acid-arrow", damage: { dice: "4d4 + 2d4", type: ["acid"] }, save: undefined },
    { id: "mind-spike", damage: { dice: "3d8", type: ["psychic"] }, save: "Wisdom" },
    { id: "inflict-wounds", damage: { dice: "2d10", type: ["necrotic"] }, save: "Constitution" },
    { id: "ray-of-sickness", damage: { dice: "2d8", type: ["poison"] }, save: undefined },
    {
      id: "meteor-swarm",
      damage: { dice: "20d6 + 20d6", type: ["fire", "bludgeoning"] },
      save: "Dexterity",
    },
    {
      id: "wall-of-ice",
      damage: { dice: "10d6 / 5d6", type: ["cold"] },
      save: "Dexterity / Constitution",
    },
    {
      id: "summon-dragon",
      damage: {
        dice: "1d6 + 4 + spell level (Rend); 2d6 (breath)",
        type: ["piercing", "acid", "cold", "fire", "lightning", "poison"],
      },
      save: "Dexterity",
    },
    {
      id: "giant-insect",
      damage: {
        dice: "1d6 + 3 + spell level + 1d4 / 1d10 + 3 + spell level",
        type: ["piercing", "poison", "bludgeoning"],
      },
      save: "Constitution",
    },
    { id: "haste", damage: undefined, save: undefined },
    { id: "beacon-of-hope", damage: undefined, save: undefined },
    { id: "cure-wounds", damage: undefined, save: undefined },
    { id: "true-strike", damage: undefined, save: undefined },
  ].forEach(({ id, damage, save }) => {
    test(`${id} deals ${damage?.dice ?? "no damage"}, with ${save ? `a ${save}` : "no"} save`, () => {
      const spell = spells.get({ id });

      expect({ damage: spell.damage, save: spell.save }).toEqual({ damage, save });
    });
  });

  [
    {
      id: "fireball",
      expected: "The damage increases by 1d6 for each spell slot level above 3.",
    },
    {
      id: "true-strike",
      expected:
        "Whether you deal Radiant damage or the weapon's normal damage type, the attack deals extra Radiant damage when you reach levels 5 (1d6), 11 (2d6), and 17 (3d6).",
    },
    { id: "color-spray", expected: undefined },
    { id: "wall-of-force", expected: undefined },
  ].forEach(({ id, expected }) => {
    test(`${id} ${expected ? "grows" : "does not grow"} at higher levels`, () => {
      expect(spells.get({ id }).atHigherLevels).toBe(expected);
    });
  });
});
