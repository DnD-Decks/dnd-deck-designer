import { describe, expect, test } from "vitest";

import { cardKey, cardSection, decks } from "./deck.model.ts";

describe("decks.get()", () => {
  (
    [
      { cls: "wizard", expected: ["resource", "feat", "spell", "weapon"] },
      { cls: "ranger", expected: ["resource", "action", "feat", "spell", "weapon"] },
      { cls: "fighter", expected: ["resource", "action", "feat", "weapon"] },
      { cls: "monk", expected: ["feat", "weapon"] },
    ] as const
  ).forEach(({ cls, expected }) => {
    test(`the ${cls} deck is laid out as ${expected.join(", ")}`, () => {
      const kinds = decks.get({ cls }).cards.map((card) => card.kind);

      expect([...new Set(kinds)]).toEqual(expected);
    });
  });

  test("without a level, the deck stops at level-1 spells", () => {
    const levels = decks
      .get({ cls: "wizard" })
      .cards.filter((card) => card.kind === "spell")
      .map((card) => card.spell.level);

    expect([...new Set(levels)]).toEqual([0, 1]);
  });

  test("a resource with copies on both rests is two cards, short rest first", () => {
    const keys = decks
      .get({ cls: "fighter" })
      .cards.filter((card) => card.kind === "resource")
      .map(cardKey);

    expect(keys).toEqual([
      "resource-fighter-second-wind-short-rest",
      "resource-fighter-second-wind-long-rest",
    ]);
  });
});

describe("decks.findCard()", () => {
  test("finds a card of every kind by its key", () => {
    const kinds = [
      "spell-cure-wounds",
      "feat-rogue-sneak-attack",
      "resource-fighter-second-wind-short-rest",
      "action-fighter-second-wind",
      "weapon-longsword",
    ].map((key) => decks.findCard({ key })?.kind);

    expect(kinds).toEqual(["spell", "feat", "resource", "action", "weapon"]);
  });

  test("returns nothing for an unknown key", () => {
    expect(decks.findCard({ key: "spell-not-a-spell" })).toBeUndefined();
  });
});

describe("cardSection()", () => {
  [
    { key: "resource-fighter-second-wind-short-rest", expected: "Resources" },
    { key: "action-fighter-second-wind", expected: "Class Actions" },
    { key: "feat-fighter-fighting-style", expected: "Class Features" },
    { key: "weapon-longsword", expected: "Weapons" },
    { key: "spell-fire-bolt", expected: "Cantrips" },
    { key: "spell-magic-missile", expected: "Level 1" },
  ].forEach(({ key, expected }) => {
    test(`${key} sits in ${expected}`, () => {
      const card = decks.findCard({ key });

      expect(card && cardSection(card)).toBe(expected);
    });
  });
});
