import { describe, expect, test } from "vitest";

import { progression } from "./progression.model.ts";

describe("progression.variant()", () => {
  (
    [
      {
        label: "a level-3 druid gets the default land",
        build: { cls: "druid", level: 3 },
        expected: { land: "temperate" },
      },
      {
        label: "a level-3 fighter gets the default subclass",
        build: { cls: "fighter", level: 3 },
        expected: { subclass: "champion" },
      },
      {
        label: "a choice that was made is kept",
        build: { cls: "fighter", level: 3, subclass: "battle-master" },
        expected: { subclass: "battle-master" },
      },
      {
        label: "below level 3 no choice counts",
        build: { cls: "druid", level: 2, land: "arid" },
        expected: {},
      },
      {
        label: "another class's choices don't count",
        build: { cls: "wizard", level: 3, land: "arid", subclass: "battle-master" },
        expected: {},
      },
    ] as const
  ).forEach(({ label, build, expected }) => {
    test(label, () => {
      expect(progression.variant(build)).toEqual(expected);
    });
  });
});
