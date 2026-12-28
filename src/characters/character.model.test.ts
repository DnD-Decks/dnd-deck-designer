import { describe, expect, test } from "vitest";

import { brunhilde, tactician } from "./character.fixture.ts";
import { characters } from "./character.model.ts";

describe("characters.create()", () => {
  test("starts a level-1 character with no picks", () => {
    const hero = characters.create({ name: "Elminster", cls: "wizard" });

    expect(hero).toEqual({
      id: expect.any(String),
      name: "Elminster",
      cls: "wizard",
      level: 1,
      picks: {},
    });
  });

  test("gives every character its own id", () => {
    const a = characters.create({ name: "A", cls: "fighter" });
    const b = characters.create({ name: "B", cls: "fighter" });

    expect(a.id).not.toBe(b.id);
  });
});

describe("characters.classLine()", () => {
  test("names the level and the class", () => {
    expect(characters.classLine(brunhilde())).toBe("Level 1 Fighter");
  });

  test("adds the subclass from level 3", () => {
    expect(characters.classLine(tactician())).toBe("Level 3 Fighter · Battle Master");
  });
});

describe("characters.parse()", () => {
  test("keeps a well-formed character", () => {
    expect(characters.parse(brunhilde())).toEqual({
      id: "f1",
      name: "Brünhilde",
      cls: "fighter",
      level: 1,
      picks: { weapons: ["longsword", "shortbow", "dagger"] },
    });
  });

  [
    { label: "a non-object", value: "fighter" },
    { label: "a missing id", value: { ...brunhilde(), id: undefined } },
    { label: "a blank name", value: { ...brunhilde(), name: "  " } },
    { label: "an unknown class", value: { ...brunhilde(), cls: "illithid" } },
    { label: "a level beyond 3", value: { ...brunhilde(), level: 4 } },
    { label: "a zero level", value: { ...brunhilde(), level: 0 } },
    { label: "a fractional level", value: { ...brunhilde(), level: 1.5 } },
    { label: "a string level", value: { ...brunhilde(), level: "3" } },
    { label: "land on another class", value: { ...brunhilde(), level: 3, land: "arid" } },
    {
      label: "land before druid level 3",
      value: { ...brunhilde(), cls: "druid", level: 2, land: "arid" },
    },
    {
      label: "an unknown land",
      value: { ...brunhilde(), cls: "druid", level: 3, land: "ocean", picks: {} },
    },
    { label: "a rule the class does not have", value: { ...brunhilde(), picks: { cantrips: [] } } },
    { label: "picks that are not strings", value: { ...brunhilde(), picks: { weapons: [1] } } },
    { label: "a custom that is not a list", value: { ...brunhilde(), picks: { custom: "x" } } },
    {
      label: "custom keys that are not strings",
      value: { ...brunhilde(), picks: { custom: [7] } },
    },
    {
      label: "a weapon the class cannot pick",
      value: { ...brunhilde(), picks: { weapons: ["x"] } },
    },
    { label: "a subclass before level 3", value: { ...tactician(), level: 2 } },
    { label: "a subclass of another class", value: { ...tactician(), cls: "rogue" } },
    { label: "an unknown subclass", value: { ...tactician(), subclass: "eldritch-knight" } },
    {
      label: "a feature picked as a maneuver",
      value: { ...tactician(), picks: { maneuvers: ["fighter-improved-critical"] } },
    },
  ].forEach(({ label, value }) =>
    test(`rejects ${label}`, () => {
      expect(characters.parse(value)).toBeUndefined();
    })
  );
});

describe("characters.toShareCode()", () => {
  test("is URL-safe", () => {
    expect(characters.toShareCode(brunhilde())).toMatch(/^[A-Za-z0-9_-]+$/);
  });
});

describe("characters.fromShareCode()", () => {
  [
    { label: "a level-1 build", hero: brunhilde() },
    {
      label: "a level-3 druid's land",
      hero: { ...brunhilde(), cls: "druid", level: 3, land: "arid", picks: {} } as const,
    },
    { label: "a Battle Master's subclass and maneuvers", hero: tactician() },
    {
      label: "custom cards",
      hero: {
        ...brunhilde(),
        picks: { ...brunhilde().picks, custom: ["spell-cure-wounds", "feat-rogue-sneak-attack"] },
      },
    },
  ].forEach(({ label, hero }) => {
    test(`restores ${label}`, () => {
      const imported = characters.fromShareCode(characters.toShareCode(hero));

      expect(imported).toEqual({ ...hero, id: expect.any(String) });
    });
  });

  test("gives the imported character its own id", () => {
    const imported = characters.fromShareCode(characters.toShareCode(brunhilde()));

    expect(imported?.id).not.toBe("f1");
  });

  [
    { label: "not base64", code: "%%%" },
    { label: "not JSON", code: btoa("fighter") },
    { label: "an invalid build", code: btoa(JSON.stringify({ cls: "illithid" })) },
    { label: "empty", code: "" },
  ].forEach(({ label, code }) =>
    test(`a code that is ${label} decodes to nothing`, () => {
      expect(characters.fromShareCode(code)).toBeUndefined();
    })
  );
});
