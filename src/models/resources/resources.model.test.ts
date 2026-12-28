import { describe, expect, test } from "vitest";

import type { Resource } from "./resources.model.ts";
import { resources } from "./resources.model.ts";

// at least one copy, and no rest outside short and long
const hasValidCopies = ({ copies }: Resource) =>
  Object.keys(copies).every((rest) => rest === "short-rest" || rest === "long-rest") &&
  Object.values(copies).some((n) => n > 0);

const manaOf = (list: readonly Resource[]) =>
  list.filter(({ mana }) => mana).map(({ id, mana, copies }) => ({ id, mana, copies }));

describe("resources.list()", () => {
  test("resource ids are unique across classes", () => {
    const ids = resources.list().map((r) => r.id);

    expect(ids).toEqual([...new Set(ids)]);
  });

  test("every resource has copies, all on a short or a long rest", () => {
    const invalid = resources
      .list()
      .filter((resource) => !hasValidCopies(resource))
      .map((r) => r.id);

    expect(invalid).toEqual([]);
  });
});

describe("resources.findAll()", () => {
  test("a level-1 warlock has one level-1 mana, back on a short rest", () => {
    expect(resources.findAll({ cls: "warlock" })).toEqual([
      { id: "warlock-mana", name: "Mana", mana: 1, copies: { "short-rest": 1 } },
    ]);
  });

  test("a class without resources returns none", () => {
    expect(resources.findAll({ cls: "rogue" })).toEqual([]);
  });

  test("a level-3 warlock has two level-2 mana and no level-1 mana", () => {
    expect(manaOf(resources.findAll({ cls: "warlock", level: 3 }))).toEqual([
      { id: "warlock-mana", mana: 2, copies: { "short-rest": 2 } },
    ]);
  });

  (["bard", "cleric", "druid", "sorcerer", "wizard"] as const).forEach((cls) => {
    test(`a level-3 ${cls} has four level-1 and two level-2 mana`, () => {
      expect(manaOf(resources.findAll({ cls, level: 3 }))).toEqual([
        { id: `${cls}-mana`, mana: 1, copies: { "long-rest": 4 } },
        { id: `${cls}-mana-2`, mana: 2, copies: { "long-rest": 2 } },
      ]);
    });
  });

  (["paladin", "ranger"] as const).forEach((cls) => {
    test(`a level-3 ${cls} has three level-1 mana and no level-2 mana`, () => {
      expect(manaOf(resources.findAll({ cls, level: 3 }))).toEqual([
        { id: `${cls}-mana`, mana: 1, copies: { "long-rest": 3 } },
      ]);
    });
  });

  (
    [
      { cls: "barbarian", id: "barbarian-rage", copies: { "short-rest": 1, "long-rest": 2 } },
      {
        cls: "cleric",
        id: "cleric-channel-divinity",
        copies: { "short-rest": 1, "long-rest": 1 },
      },
      { cls: "druid", id: "druid-wild-shape", copies: { "short-rest": 1, "long-rest": 1 } },
      { cls: "monk", id: "monk-focus-points", copies: { "short-rest": 3 } },
      { cls: "paladin", id: "paladin-lay-on-hands", copies: { "long-rest": 15 } },
      {
        cls: "paladin",
        id: "paladin-channel-divinity",
        copies: { "short-rest": 1, "long-rest": 1 },
      },
      { cls: "sorcerer", id: "sorcerer-sorcery-points", copies: { "long-rest": 3 } },
    ] as const
  ).forEach(({ cls, id, copies }) => {
    test(`${id} has its SRD copies at level 3`, () => {
      const found = resources.findAll({ cls, level: 3 }).find((resource) => resource.id === id);

      expect(found?.copies).toEqual(copies);
    });
  });
});

describe("resources.recharges()", () => {
  [
    {
      label: "Second Wind: its short-rest copy first",
      id: "fighter-second-wind",
      expected: ["short-rest", "long-rest"],
    },
    {
      label: "Bardic Inspiration: long rest only",
      id: "bard-bardic-inspiration",
      expected: ["long-rest"],
    },
    { label: "Warlock mana: short rest only", id: "warlock-mana", expected: ["short-rest"] },
  ].forEach(({ label, id, expected }) => {
    test(label, () => {
      expect(resources.recharges(resources.get({ id }))).toEqual(expected);
    });
  });
});
