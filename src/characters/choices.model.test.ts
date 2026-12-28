import { describe, expect, test } from "vitest";

import { classes } from "src/models/class/classes.model.ts";
import { progression } from "src/models/class/progression.model";
import { tactician } from "./character.fixture.ts";
import { choices } from "./choices.model.ts";

import type { CharacterClass } from "src/models/class/classes.model";
import type { CharacterLevel } from "src/models/class/progression.model";
import type { Build, ChoiceRuleId } from "./choices.model.ts";

type RuleAt = { cls: CharacterClass; level: CharacterLevel; id: ChoiceRuleId };

const ruleOf = ({ cls, level, id }: RuleAt) => {
  const rule = choices.for({ cls, level }).find((candidate) => candidate.id === id);
  if (!rule) throw new Error(`no ${id} rule for a level-${level} ${cls}`);
  return rule;
};

// each issue with its rule cut down to the id: { rule: "cantrips", problem: "missing", count: 3 }
const issuesOf = (build: Build) =>
  choices.validate(build).map(({ rule, ...issue }) => ({ rule: rule.id, ...issue }));

describe("choices.for()", () => {
  (
    [
      { cls: "bard", cantrips: 2, prepared: [4, 5, 6] },
      { cls: "cleric", cantrips: 3, prepared: [4, 5, 6] },
      { cls: "druid", cantrips: 2, prepared: [4, 5, 6] },
      { cls: "sorcerer", cantrips: 4, prepared: [2, 4, 6] },
      { cls: "warlock", cantrips: 2, prepared: [2, 3, 4] },
      { cls: "wizard", cantrips: 3, prepared: [4, 5, 6] },
    ] as const
  ).forEach(({ cls, cantrips, prepared }) => {
    test(`a ${cls} picks ${cantrips} cantrips, and ${prepared.join(" / ")} prepared spells at levels 1 / 2 / 3`, () => {
      const picksAt = (id: ChoiceRuleId) =>
        progression.levels.map((level) => ruleOf({ cls, level, id }).pick);

      expect({ cantrips: picksAt("cantrips"), prepared: picksAt("prepared") }).toEqual({
        cantrips: [cantrips, cantrips, cantrips],
        prepared,
      });
    });
  });

  (["paladin", "ranger"] as const).forEach((cls) => {
    test(`a ${cls} picks no cantrips, and 2 / 3 / 4 prepared spells at levels 1 / 2 / 3`, () => {
      const rules = progression.levels.map((level) =>
        choices.for({ cls, level }).map(({ id, pick }) => ({ id, pick }))
      );

      expect(rules).toEqual([
        [
          { id: "prepared", pick: 2 },
          { id: "weapons", pick: 2 },
        ],
        [
          { id: "prepared", pick: 3 },
          { id: "weapons", pick: 2 },
        ],
        [
          { id: "prepared", pick: 4 },
          { id: "weapons", pick: 2 },
        ],
      ]);
    });
  });

  (
    [
      { cls: "barbarian", count: 2 },
      { cls: "fighter", count: 3 },
      { cls: "rogue", count: 2 },
    ] as const
  ).forEach(({ cls, count }) => {
    test(`a ${cls} must pick ${count} Weapon Mastery weapons and nothing else`, () => {
      expect(choices.for({ cls, level: 1 })).toEqual([
        { id: "weapons", label: "Weapon Mastery", pick: count, from: { kind: "weapon" } },
      ]);
    });
  });

  test("a monk has no spells to pick, and its weapons are optional", () => {
    expect(choices.for({ cls: "monk", level: 1 })).toEqual([
      { id: "weapons", label: "Weapons", pick: 2, optional: true, from: { kind: "weapon" } },
    ]);
  });
});

describe("choices.options()", () => {
  classes
    .list()
    .flatMap(({ id: cls }) => progression.levels.map((level) => ({ cls, level })))
    .forEach(({ cls, level }) => {
      test(`a level-${level} ${cls} has enough options to complete every choice`, () => {
        const picks = Object.fromEntries(
          choices
            .for({ cls, level })
            .map((rule) => [rule.id, choices.options({ cls, rule }).slice(0, rule.pick)])
        );

        expect(choices.validate({ cls, level, picks })).toEqual([]);
      });
    });

  (
    [
      { level: 2, expected: ["shield"] },
      { level: 3, expected: ["shield", "misty-step"] },
    ] as const
  ).forEach(({ level, expected }) => {
    test(`a level-${level} wizard can prepare ${expected.join(" and ")}`, () => {
      const rule = ruleOf({ cls: "wizard", level, id: "prepared" });

      const options = choices.options({ cls: "wizard", rule });

      expect(options.filter((id) => ["shield", "misty-step"].includes(id))).toEqual(expected);
    });
  });

  test("an always-prepared spell is not offered as a choice", () => {
    const rule = ruleOf({ cls: "cleric", level: 3, id: "prepared" });

    expect(choices.options({ cls: "cleric", rule })).not.toContain("bless");
  });
});

describe("choices.reconcile()", () => {
  test("a lower level drops the spells out of reach, then the ones over the limit", () => {
    const picks = {
      cantrips: ["fire-bolt"],
      prepared: ["misty-step", "shield", "magic-missile", "mage-armor", "detect-magic", "sleep"],
      weapons: ["dagger"],
    };

    expect(choices.reconcile({ cls: "wizard", level: 1, picks })).toEqual({
      cantrips: ["fire-bolt"],
      prepared: ["shield", "magic-missile", "mage-armor", "detect-magic"],
      weapons: ["dagger"],
    });
  });

  test("a spell that is now always prepared leaves the picks", () => {
    const picks = { prepared: ["hunters-mark", "cure-wounds"] };

    expect(choices.reconcile({ cls: "ranger", level: 1, picks })).toEqual({
      prepared: ["cure-wounds"],
    });
  });

  (
    [
      { label: "another subclass", change: { subclass: "champion" } },
      { label: "a lower level", change: { level: 2 } },
    ] as const
  ).forEach(({ label, change }) => {
    test(`${label} drops the maneuvers, and keeps weapons and custom cards`, () => {
      const picks = { ...tactician().picks, custom: ["spell-cure-wounds"] };

      expect(choices.reconcile({ ...tactician(), picks, ...change })).toEqual({
        weapons: ["longsword", "dagger", "shortbow"],
        custom: ["spell-cure-wounds"],
      });
    });
  });
});

describe("choices.validate()", () => {
  test("an empty wizard build is missing cantrips and prepared spells", () => {
    expect(issuesOf({ cls: "wizard", level: 1, picks: {} })).toEqual([
      { rule: "cantrips", problem: "missing", count: 3 },
      { rule: "prepared", problem: "missing", count: 4 },
    ]);
  });

  test("a complete Battle Master has no issues", () => {
    expect(issuesOf(tactician())).toEqual([]);
  });

  test("an optional rule left empty is not an issue", () => {
    expect(issuesOf({ cls: "monk", level: 1, picks: {} })).toEqual([]);
  });

  test("reports how many picks are over the limit", () => {
    const picks = { weapons: ["longsword", "greatsword", "longbow", "dagger"] };

    expect(issuesOf({ cls: "fighter", level: 1, picks })).toEqual([
      { rule: "weapons", problem: "too-many", count: 1 },
    ]);
  });

  test("reports ids the class cannot pick", () => {
    const picks = { cantrips: ["fire-bolt", "not-a-spell"] };

    expect(issuesOf({ cls: "wizard", level: 1, picks })).toEqual([
      { rule: "cantrips", problem: "unknown", ids: ["not-a-spell"] },
      { rule: "prepared", problem: "missing", count: 4 },
    ]);
  });

  test("the same maneuver twice counts once", () => {
    const picks = { ...tactician().picks, maneuvers: ["fighter-riposte", "fighter-riposte"] };

    expect(issuesOf({ ...tactician(), picks })).toEqual([
      { rule: "maneuvers", problem: "missing", count: 2 },
    ]);
  });

  test("a fighter feature that is not a maneuver can't be picked as one", () => {
    const picks = { ...tactician().picks, maneuvers: ["fighter-fighting-style"] };

    expect(issuesOf({ ...tactician(), picks })).toEqual([
      { rule: "maneuvers", problem: "unknown", ids: ["fighter-fighting-style"] },
    ]);
  });

  test("an always-prepared spell in an older build doesn't count as a pick, nor as unknown", () => {
    const picks = { prepared: ["hunters-mark", "cure-wounds"], weapons: ["longsword", "dagger"] };

    expect(issuesOf({ cls: "ranger", level: 1, picks })).toEqual([
      { rule: "prepared", problem: "missing", count: 1 },
    ]);
  });

  test("a spell among the weapons is unknown", () => {
    const picks = { prepared: ["cure-wounds", "goodberry"], weapons: ["hunters-mark"] };

    expect(issuesOf({ cls: "ranger", level: 1, picks })).toEqual([
      { rule: "weapons", problem: "unknown", ids: ["hunters-mark"] },
    ]);
  });
});

describe("choices.picked()", () => {
  test("groups ids by card kind, with the always-prepared spells among them", () => {
    const picks = { prepared: ["guiding-bolt"], weapons: ["mace"] };

    expect(choices.picked({ cls: "cleric", level: 3, picks })).toEqual({
      spell: new Set(["aid", "bless", "cure-wounds", "lesser-restoration", "guiding-bolt"]),
      weapon: new Set(["mace"]),
      feat: new Set(),
    });
  });
});
