import { describe, expect, test } from "vitest";

import { classes } from "src/models/class/classes.model.ts";
import { feats } from "./feats.model.ts";

// every feat up to level 3; Battle Master replaces Champion, so its feats come on top
const featsByClass = () => [
  ...classes.list().map(({ id }) => ({ cls: id, list: feats.findAll({ cls: id, level: 3 }) })),
  { cls: "fighter", list: battleMasterFeats() },
];

const battleMasterFeats = () =>
  feats
    .findAll({ cls: "fighter", level: 3, subclass: "battle-master" })
    .filter((feat) => feat.subclass === "battle-master");

describe("feats.findAll()", () => {
  test("every class has at least one level-1 feat", () => {
    const missing = classes
      .list()
      .filter((c) => feats.findAll({ cls: c.id }).length === 0)
      .map((c) => c.id);

    expect(missing).toEqual([]);
  });

  test("feat ids are unique across classes and subclasses", () => {
    const ids = featsByClass().flatMap(({ list }) => list.map((feat) => feat.id));

    expect(ids).toEqual([...new Set(ids)]);
  });

  test("every feat is described, and its id starts with its class", () => {
    const malformed = featsByClass().flatMap(({ cls, list }) =>
      list.filter((f) => !f.id.startsWith(`${cls}-`) || !f.description).map((f) => f.id)
    );

    expect(malformed).toEqual([]);
  });

  test("every Battle Master feat credits its Player's Handbook page", () => {
    const uncredited = battleMasterFeats()
      .filter(({ provenance }) => provenance?.source !== "phb-2024" || !provenance.page)
      .map((feat) => feat.id);

    expect(uncredited).toEqual([]);
  });

  (
    [
      { level: 1, dice: "1d6" },
      { level: 2, dice: "1d6" },
      { level: 3, dice: "2d6" },
    ] as const
  ).forEach(({ level, dice }) => {
    test(`a level-${level} rogue reads Sneak Attack as ${dice}`, () => {
      const sneakAttack = feats
        .findAll({ cls: "rogue", level })
        .find((feat) => feat.id === "rogue-sneak-attack");

      expect(sneakAttack?.description).toContain(`an extra ${dice} damage`);
    });
  });

  (
    [
      { level: 1, expected: [] },
      { level: 2, expected: ["fighter-action-surge", "fighter-tactical-mind"] },
      {
        level: 3,
        expected: [
          "fighter-action-surge",
          "fighter-tactical-mind",
          "fighter-improved-critical",
          "fighter-remarkable-athlete",
        ],
      },
    ] as const
  ).forEach(({ level, expected }) => {
    test(`a level-${level} fighter has unlocked ${expected.length} feats beyond level 1`, () => {
      const unlocked = feats
        .findAll({ cls: "fighter", level })
        .filter((feat) => (feat.level ?? 1) > 1)
        .map((feat) => feat.id);

      expect(unlocked).toEqual(expected);
    });
  });
});
