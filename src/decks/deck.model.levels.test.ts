import type { Character } from "src/characters/character.model";
import { choices } from "src/characters/choices.model";
import { cardName, cardProvenance, decks } from "src/decks/deck.model";
import type { CharacterClass } from "src/models/class/classes.model";
import { classes } from "src/models/class/classes.model";
import type { CharacterLevel, LandType } from "src/models/class/progression.model";
import { progression } from "src/models/class/progression.model";
import { describe, expect, test } from "vitest";
import { tactician } from "../characters/character.fixture.ts";

const completeHero = ({ cls, level }: { cls: CharacterClass; level: CharacterLevel }) => {
  const picks = Object.fromEntries(
    choices
      .for({ cls, level })
      .map((rule) => [rule.id, choices.options({ cls, rule }).slice(0, rule.pick)])
  );
  return { id: cls, name: cls, cls, level, picks };
};

const keysOf = (character: Character) =>
  decks.forCharacter(character).entries.map(({ key }) => key);

const spellKeys = (character: Character) =>
  keysOf(character)
    .filter((key) => key.startsWith("spell-"))
    .sort();

describe("decks.forCharacter()", () => {
  classes
    .list()
    .flatMap(({ id: cls }) => progression.levels.map((level) => ({ cls, level })))
    .forEach(({ cls, level }) => {
      test(`a level-${level} ${cls} gets unique cards, every always-prepared spell and no later feat`, () => {
        const hero = completeHero({ cls, level });

        const { entries } = decks.forCharacter(hero);

        const keys = entries.map(({ key }) => key);

        expect(keys).toEqual([...new Set(keys)]);
        expect({
          missingSpells: progression
            .alwaysPrepared(hero)
            .filter((id) => !keys.includes(`spell-${id}-0`)),
          laterFeats: entries.filter(
            ({ card }) => card.kind === "feat" && (card.feat.level ?? 1) > level
          ),
        }).toEqual({ missingSpells: [], laterFeats: [] });
      });
    });

  test("a level-3 wizard keeps a level-2 spell and gets one card per mana", () => {
    const keys = keysOf({
      id: "w",
      name: "Wizard",
      cls: "wizard",
      level: 3,
      picks: { prepared: ["misty-step", "shield"] },
    });

    expect({
      spells: keys.filter((key) => key.startsWith("spell-")),
      resources: keys.filter((key) => key.startsWith("resource-")),
    }).toEqual({
      spells: ["spell-shield-0", "spell-misty-step-0"],
      resources: [
        "resource-wizard-mana-long-rest-0",
        "resource-wizard-mana-long-rest-1",
        "resource-wizard-mana-long-rest-2",
        "resource-wizard-mana-long-rest-3",
        "resource-wizard-mana-2-long-rest-0",
        "resource-wizard-mana-2-long-rest-1",
      ],
    });
  });

  test("a druid's land decides the granted spells, and each land keeps its own deck", () => {
    const druid = (land: LandType): Character => ({
      id: "d",
      name: "Druid",
      cls: "druid",
      level: 3,
      land,
      picks: {},
    });

    expect({ arid: spellKeys(druid("arid")), temperate: spellKeys(druid("temperate")) }).toEqual({
      arid: [
        "spell-blur-0",
        "spell-burning-hands-0",
        "spell-fire-bolt-0",
        "spell-speak-with-animals-0",
      ],
      temperate: [
        "spell-misty-step-0",
        "spell-shocking-grasp-0",
        "spell-sleep-0",
        "spell-speak-with-animals-0",
      ],
    });
  });

  test("a Battle Master gets four Superiority Dice and only the picked maneuvers", () => {
    expect(keysOf(tactician())).toEqual([
      "resource-fighter-second-wind-short-rest-0",
      "resource-fighter-second-wind-long-rest-0",
      "resource-fighter-action-surge-short-rest-0",
      "resource-fighter-superiority-dice-short-rest-0",
      "resource-fighter-superiority-dice-short-rest-1",
      "resource-fighter-superiority-dice-short-rest-2",
      "resource-fighter-superiority-dice-short-rest-3",
      "action-fighter-second-wind-0",
      "feat-fighter-fighting-style-0",
      "feat-fighter-weapon-mastery-0",
      "feat-fighter-action-surge-0",
      "feat-fighter-tactical-mind-0",
      "feat-fighter-combat-superiority-0",
      "feat-fighter-student-of-war-0",
      "feat-fighter-precision-attack-0",
      "feat-fighter-riposte-0",
      "feat-fighter-trip-attack-0",
      "weapon-dagger-0",
      "weapon-shortbow-0",
      "weapon-longsword-0",
    ]);
  });

  test("a level-3 fighter without a subclass is a Champion, even after a Battle Master deck", () => {
    decks.get(tactician());

    const keys = keysOf({ id: "f", name: "Fighter", cls: "fighter", level: 3, picks: {} });

    expect(keys).toEqual([
      "resource-fighter-second-wind-short-rest-0",
      "resource-fighter-second-wind-long-rest-0",
      "resource-fighter-action-surge-short-rest-0",
      "action-fighter-second-wind-0",
      "feat-fighter-fighting-style-0",
      "feat-fighter-weapon-mastery-0",
      "feat-fighter-action-surge-0",
      "feat-fighter-tactical-mind-0",
      "feat-fighter-improved-critical-0",
      "feat-fighter-remarkable-athlete-0",
    ]);
  });
});

describe("cardProvenance()", () => {
  test("only the Battle Master cards of a fighter are not open content", () => {
    const notOpen = decks
      .forCharacter(tactician())
      .entries.filter(({ card }) => !cardProvenance(card).openContent)
      .map(({ card }) => cardName(card));

    expect([...new Set(notOpen)]).toEqual([
      "Superiority Die (Short Rest)",
      "Combat Superiority",
      "Student of War",
      "Precision Attack",
      "Riposte",
      "Trip Attack",
    ]);
  });
});
