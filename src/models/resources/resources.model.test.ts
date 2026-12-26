import assert from "node:assert/strict";
import { describe, expect, test } from "vitest";

import { classes } from "src/models/class/classes.model.ts";
import { resources } from "./resources.model.ts";

const allResources = () => classes.list().flatMap((c) => resources.findAll({ cls: c.id }));

// every resource has at least one copy, and no rest outside short and long
const invalidResources = () =>
  allResources()
    .filter(({ copies }) => {
      const rests = Object.keys(copies);
      const valid = rests.every((rest) => rest === "short-rest" || rest === "long-rest");
      return !valid || Object.values(copies).every((n) => !n);
    })
    .map((r) => r.id);

describe("resources.findAll()", () => {
  test("warlock mana is the Pact Magic slot: one level-1 copy a short rest brings back", () => {
    expect(resources.findAll({ cls: "warlock" })).toEqual([
      { id: "warlock-mana", name: "Mana", mana: 1, copies: { "short-rest": 1 } },
    ]);
  });

  test("a class with no vendored resources returns none", () => {
    expect(resources.findAll({ cls: "rogue" })).toEqual([]);
  });

  test("resource ids are unique across classes, each with copies on a short or long rest", () => {
    const ids = allResources().map((r) => r.id);

    expect(ids).toEqual([...new Set(ids)]);
    expect(invalidResources()).toEqual([]);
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

  test("an unknown resource throws", () => {
    expect(() => resources.get({ id: "nope" })).toThrow("Unknown resource: nope");
  });
});

test("warlock reaches two level-two Pact Magic slots, without ordinary spell slots", () => {
  const cards = resources.findAll({ cls: "warlock", level: 3 });
  const mana = cards.find((card) => card.id === "warlock-mana");
  assert.deepEqual(mana?.copies, { "short-rest": 2 });
  assert.equal(mana?.mana, 2);
  assert.ok(!cards.some((card) => card.name === "Level 2 Mana"));
  assert.ok(cards.some((card) => card.name === "Magical Cunning"));
});

test("level-three full casters have four first-level and two second-level slots", () => {
  for (const cls of ["bard", "cleric", "druid", "sorcerer", "wizard"] as const) {
    const cards = resources.findAll({ cls, level: 3 });
    assert.equal(cards.find((card) => card.id === `${cls}-mana`)?.copies["long-rest"], 4, cls);
    assert.equal(cards.find((card) => card.id === `${cls}-mana-2`)?.copies["long-rest"], 2, cls);
  }
});

test("half casters retain only first-level slots through level three", () => {
  for (const cls of ["paladin", "ranger"] as const) {
    const cards = resources.findAll({ cls, level: 3 });
    assert.equal(cards.find((card) => card.id === `${cls}-mana`)?.copies["long-rest"], 3);
    assert.ok(!cards.some((card) => card.id === `${cls}-mana-2`));
  }
});

test("level-three resources use SRD pool sizes", () => {
  for (const [cls, id, copies] of [
    ["barbarian", "rage", { "short-rest": 1, "long-rest": 2 }],
    ["cleric", "channel-divinity", { "short-rest": 1, "long-rest": 1 }],
    ["druid", "wild-shape", { "short-rest": 1, "long-rest": 1 }],
    ["monk", "focus-points", { "short-rest": 3 }],
    ["paladin", "lay-on-hands", { "long-rest": 15 }],
    ["paladin", "channel-divinity", { "short-rest": 1, "long-rest": 1 }],
    ["sorcerer", "sorcery-points", { "long-rest": 3 }],
  ] as const) {
    assert.deepEqual(
      resources.findAll({ cls, level: 3 }).find((card) => card.id === `${cls}-${id}`)?.copies,
      copies,
      `${cls} ${id}`
    );
  }
});
