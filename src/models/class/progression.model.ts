import progressionData from "../../data/classes/class-progression.json" with { type: "json" };

import type { CharacterClass } from "src/models/class/classes.model";
import type { Provenance } from "src/models/provenance/provenance.model";
import type { RestType } from "src/models/rest/rest-actions.model";

export type CharacterLevel = 1 | 2 | 3;
export type LandType = "arid" | "polar" | "temperate" | "tropical";
export type SubclassId = "champion" | "battle-master";
type SubclassOption = { id: SubclassId; label: string; provenance?: Provenance };

type LevelProgression = {
  prepared?: number;
  slots?: number[];
  pactLevel?: number;
  /** copies per rest at this level, by resource id without its class prefix; omitted, the resource's own */
  copies?: Record<string, Partial<Record<RestType, number>>>;
};

type ClassProgression = {
  subclass: string;
  subclasses?: SubclassOption[];
  levels: Record<CharacterLevel, LevelProgression>;
  alwaysPrepared?: Partial<Record<CharacterLevel, string[]>>;
  landSpells?: Record<LandType, string[]>;
};

const DATA = progressionData as Record<CharacterClass, ClassProgression>;
type ClassLevel = { cls: CharacterClass; level: CharacterLevel };
type Variant = { land?: LandType; subclass?: SubclassId };

const LEVELS: readonly CharacterLevel[] = [1, 2, 3];
const LANDS: readonly LandType[] = ["arid", "polar", "temperate", "tropical"];

const SUBCLASS_LEVEL = 3;
// characters saved before these choices existed have neither
const DEFAULT_LAND: LandType = "temperate";
const DEFAULT_SUBCLASS: SubclassId = "champion";

export const progression = {
  levels: LEVELS,

  isLevel(value: unknown): value is CharacterLevel {
    return LEVELS.some((level) => level === value);
  },

  /** the lands to choose from: none unless the class has land spells and its subclass */
  lands({ cls, level }: ClassLevel) {
    return level >= SUBCLASS_LEVEL && DATA[cls].landSpells ? LANDS : [];
  },

  /** the subclasses to choose from: none while the class has only one */
  subclasses({ cls, level }: ClassLevel) {
    return level >= SUBCLASS_LEVEL ? (DATA[cls].subclasses ?? []) : [];
  },

  /** the land and subclass that count for this class and level, defaults filled in */
  variant({ cls, level, land, subclass }: ClassLevel & Variant): Variant {
    return {
      ...(progression.lands({ cls, level }).length > 0 && { land: land ?? DEFAULT_LAND }),
      ...(progression.subclasses({ cls, level }).length > 0 && {
        subclass: subclass ?? DEFAULT_SUBCLASS,
      }),
    };
  },

  /** whether a feat or a resource is there at this level, for this subclass */
  unlocked({
    item,
    level,
    subclass = DEFAULT_SUBCLASS,
  }: {
    item: { level?: CharacterLevel; subclass?: SubclassId };
    level: CharacterLevel;
    subclass?: SubclassId;
  }) {
    return (item.level ?? 1) <= level && (!item.subclass || item.subclass === subclass);
  },

  get({ cls, level = 1 }: { cls: CharacterClass; level?: CharacterLevel }) {
    return DATA[cls].levels[level];
  },

  spellLevel({ cls, level }: { cls: CharacterClass; level: CharacterLevel }) {
    const current = progression.get({ cls, level });
    return current.pactLevel === 2 || (current.slots?.[1] ?? 0) > 0 ? 2 : 1;
  },

  subclass({ cls, level, subclass = DEFAULT_SUBCLASS }: ClassLevel & Variant) {
    if (level < SUBCLASS_LEVEL) return undefined;
    const chosen = DATA[cls].subclasses?.find((option) => option.id === subclass);
    return chosen?.label ?? DATA[cls].subclass;
  },

  alwaysPrepared({ cls, level, land = DEFAULT_LAND }: ClassLevel & Variant) {
    const data = DATA[cls];
    return [
      ...LEVELS.filter((unlocked) => unlocked <= level).flatMap(
        (unlocked) => data.alwaysPrepared?.[unlocked] ?? []
      ),
      ...(level >= SUBCLASS_LEVEL ? (data.landSpells?.[land] ?? []) : []),
    ];
  },
};
