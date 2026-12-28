import classActionsData from "../../data/class-actions/class-actions.json" with { type: "json" };
import { lookup } from "../../lib/lookup.ts";

import type { ActionTiming } from "src/models/actions/combat.model";
import type { CharacterClass } from "src/models/class/classes.model";
import type { Provenance } from "src/models/provenance/provenance.model";

/** What a class does with a resource: the resource card is the token, this card spends it. */
export type ClassAction = {
  id: string;
  name: string;
  /** `amount` defaults to 1; "X" is as many cards as the player chooses (Lay on Hands) */
  cost: { resource: string; amount?: number | "X" };
  timing: ActionTiming;
  range: string;
  duration: string;
  description: string;
  provenance?: Provenance;
};

const CLASS_DATA = classActionsData as Partial<Record<CharacterClass, ClassAction[]>>;

const TABLE = lookup({ items: Object.values(CLASS_DATA).flat(), key: "id", label: "class action" });

export const classActions = {
  findAll({ cls }: { cls: CharacterClass }) {
    return CLASS_DATA[cls] ?? [];
  },
  get: ({ id }: { id: string }) => TABLE.get(id),
  find: ({ id }: { id: string }) => TABLE.find(id),
  list: TABLE.list,
};
