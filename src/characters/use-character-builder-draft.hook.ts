import { useState } from "react";
import type { Character, Picks } from "src/characters/character.model";
import { characters } from "src/characters/character.model";
import type {
  Build,
  ChoiceIssue,
  ChoiceSelection,
  ChoiceSource,
} from "src/characters/choices.model";
import { choices } from "src/characters/choices.model";
import { decks } from "src/decks/deck.model";
import type { CharacterClass } from "src/models/class/classes.model";
import { progression } from "src/models/class/progression.model";
import { characterStorage } from "src/services/character.storage";
import { useLocation } from "wouter";

export type BuilderStep = "class" | ChoiceSource["kind"] | "custom";

export type Missing = { step: BuilderStep | "name"; message: string };

const CHOICE_STEPS: ChoiceSource["kind"][] = ["spell", "feat", "weapon"];

function issueMessage(issue: ChoiceIssue) {
  switch (issue.problem) {
    case "missing":
      return `${issue.rule.label}: choose ${issue.count} more.`;
    case "too-many":
      return `${issue.rule.label}: remove ${issue.count} choices.`;
    case "unknown":
      return `${issue.rule.label}: remove unavailable choices.`;
  }
}

// a stored custom key may name a card the data no longer ships — keep only real ones
function withKnownCustom(picks: Picks) {
  if (!picks.custom?.length) return picks;
  const known = picks.custom.filter((key) => decks.findCard({ key }));
  if (known.length) return { ...picks, custom: known };
  const { custom: _dropped, ...rest } = picks;
  return rest;
}

// a fighter has no spells to choose: its steps are ["class", "weapon"]
function stepsFor(build: Build | undefined): BuilderStep[] {
  const kinds = new Set(build && choices.for(build).map((rule) => rule.from.kind));
  return [
    "class",
    ...CHOICE_STEPS.filter((kind) => kinds.has(kind)),
    // the custom cards from the catalog get a step of their own, only while some exist
    ...(build?.picks.custom?.length ? (["custom"] as const) : []),
  ];
}

type Draft = Omit<Build, "cls"> & { cls?: CharacterClass };

const hasClass = (draft: Draft): draft is Build => draft.cls !== undefined;

const reconciled = (draft: Draft) =>
  hasClass(draft) ? { ...draft, picks: choices.reconcile(draft) } : draft;

function startingDraft(initial: Character | undefined): Draft {
  if (!initial) return { level: 1, picks: {} };
  const { cls, level, land, subclass } = initial;
  return { cls, level, land, subclass, picks: withKnownCustom(choices.reconcile(initial)) };
}

export function useCharacterBuilderDraft(initial?: Character) {
  const [, navigate] = useLocation();
  // the draft remembers a land or subclass while the level hides it; `variant` is what counts now
  const [draft, setDraft] = useState(() => startingDraft(initial));
  const [name, setName] = useState(initial?.name ?? "");
  const [failed, setFailed] = useState(false);

  const { cls, level, picks } = draft;
  const variant = hasClass(draft) ? progression.variant(draft) : {};
  const build = cls && { cls, level, picks, ...variant };
  const issues = build ? choices.validate(build) : [];
  const missing: Missing[] = [
    ...(!cls ? [{ step: "class" as const, message: "Choose a class." }] : []),
    ...issues.map((issue) => ({ step: issue.rule.from.kind, message: issueMessage(issue) })),
    ...(!name.trim() ? [{ step: "name" as const, message: "Enter a character name." }] : []),
  ];

  const chooseClass = (selected: CharacterClass) => {
    if (cls !== selected) setDraft({ cls: selected, level, picks: {} });
  };

  const change = (patch: Partial<Pick<Build, "level" | "land" | "subclass">>) =>
    setDraft((now) => reconciled({ ...now, ...patch }));

  const pick = (patch: Picks) => setDraft((now) => ({ ...now, picks: { ...now.picks, ...patch } }));

  const save = () => {
    if (!build || missing.length) return;
    const trimmedName = name.trim();
    const { id } = initial ?? characters.create({ cls: build.cls, name: trimmedName });
    if (characterStorage.save({ id, name: trimmedName, ...build })) navigate(`/character/${id}`);
    else setFailed(true);
  };

  return {
    build,
    cls,
    level,
    ...variant,
    custom: picks.custom,
    name,
    failed,
    steps: stepsFor(build),
    missing,
    chooseClass,
    change,
    choosePicks: ({ ruleId, ids }: ChoiceSelection) => pick({ [ruleId]: ids }),
    chooseCustom: (ids: readonly string[]) => pick({ custom: ids }),
    setName,
    save,
  };
}
