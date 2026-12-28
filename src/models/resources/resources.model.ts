import resourcesData from "../../data/resources/resources.json" with { type: "json" };

import type { CharacterClass } from "src/models/class/classes.model";
import type { CharacterLevel, SubclassId } from "src/models/class/progression.model";
import type { Provenance } from "src/models/provenance/provenance.model";
import type { RestType } from "src/models/rest/rest-actions.model";
import { lookup } from "../../lib/lookup.ts";
import { progression } from "../class/progression.model.ts";
import { restActions } from "../rest/rest-actions.model.ts";

/** A token a player spends: one card per copy, each copy coming back on its own rest. */
export type Resource = {
  id: string;
  name: string;
  /** the symbol a class action prints as its cost */
  icon?: string;
  /** a spell slot: the level printed inside the mana gem */
  mana?: number;
  /** Second Wind is `{ "short-rest": 1, "long-rest": 1 }`: one copy a short rest brings back, one only a long rest */
  copies: Partial<Record<RestType, number>>;
  level?: CharacterLevel;
  subclass?: SubclassId;
  provenance?: Provenance;
};

const CLASS_DATA = resourcesData as Partial<Record<CharacterClass, Resource[]>>;

const TABLE = lookup({ items: Object.values(CLASS_DATA).flat(), key: "id", label: "resource" });

// a Second Wind deck lays its short-rest copy before its long-rest one
const RECHARGES: RestType[] = ["short-rest", "long-rest"];

export const resources = {
  findAll({
    cls,
    level = 1,
    subclass = "champion",
  }: { cls: CharacterClass; level?: CharacterLevel; subclass?: SubclassId }): Resource[] {
    const current = progression.get({ cls, level });
    const [firstLevelSlots, secondLevelSlots = 0] = current.slots ?? [];
    const cards = (CLASS_DATA[cls] ?? [])
      .filter((resource) => (resource.level ?? 1) <= level)
      .filter((resource) => !resource.subclass || resource.subclass === subclass)
      .map((resource): Resource => {
        if (resource.mana && firstLevelSlots) {
          const [rest] = resources.recharges(resource);
          return {
            ...resource,
            mana: current.pactLevel ?? resource.mana,
            copies: { [rest]: firstLevelSlots },
          };
        }
        const suffix = resource.id.slice(cls.length + 1);
        return { ...resource, copies: current.copies?.[suffix] ?? resource.copies };
      });
    if (secondLevelSlots > 0)
      cards.push({
        id: `${cls}-mana-2`,
        name: "Level 2 Mana",
        mana: 2,
        copies: { "long-rest": secondLevelSlots },
      });
    return cards;
  },

  get: ({ id }: { id: string }) => TABLE.get(id),
  find: ({ id }: { id: string }) => TABLE.find(id),
  list: TABLE.list,

  /** the twin copies of Second Wind read apart: "Second Wind (Short Rest)" */
  tokenName({ resource, recharge }: { resource: Resource; recharge: RestType }) {
    return `${resource.name} (${restActions.get({ id: recharge }).label})`;
  },

  /** the rests this resource has copies for, short rest first */
  recharges(resource: Resource) {
    return RECHARGES.filter((rest) => (resource.copies[rest] ?? 0) > 0);
  },
};
