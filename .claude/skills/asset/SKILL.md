---
name: asset
description: Render the image-generation prompt for a deck card's background art (spell, class feature, class resource or weapon — ChatGPT-oriented) and create or update its `[asset]:` GitHub issue. Also runs in batch over every level-1 card. Use when asked for card art prompts or asset issues, e.g. `/asset fire bolt`, `/asset rogue sneak attack`, `/asset all`.
argument-hint: <card name | card id | class + name | all [spells|feats|resources|masteries]> [--dry-run]
---

# /asset — art prompt + asset issue for a deck card

Given a card, render its image-generation prompt from the template in this folder and upsert the matching `[asset]:` GitHub issue so an art contributor can pick it up. With `all`, do it for every card a level-1 character can hold.

Flags:

- `--dry-run` — steps 1–3 only: resolve, render, print. Never touches GitHub.

## Card kinds and asset identity

Every card the deck renders (`src/decks/deck.model.ts` → `DeckCard`) gets exactly one asset. The asset id is the file name under `public/art/`: `<asset-id>.png` or `<asset-id>.jpg`. A contribution is never WebP; those are copies we make from it.

| Kind | Data | Asset id | Orientation | Shared across classes? |
| --- | --- | --- | --- | --- |
| spell | `src/data/spells/spells-level-*.json` (objects keyed by spell id) | `<spell-id>` — `fire-bolt` | portrait 5:7 | yes: one painting per spell, Wizard and Sorcerer both use the `fire-bolt` painting. Never create per-class variants. |
| feat (class feature) | `src/data/feats/<class>-feats.json` (arrays) | the JSON `id`, already class-prefixed — `rogue-sneak-attack` | **landscape 7:5** | no: `wizard-spellcasting` and `cleric-spellcasting` are different paintings (their text and imagery differ). |
| resource (token) | `src/data/resources/<class>-resources.json` (arrays) | `resource-<id>` — `resource-barbarian-rage`; every mana resource shares `resource-mana` | portrait 5:7 | no, except mana. |
| class action | `src/data/class-actions/<class>-class-actions.json` (arrays) | the JSON `id`, the same as the resource it spends — `barbarian-rage` | portrait 5:7 | no. |
| weapon | `src/data/gear/weapons.json` (array) | `weapon-<id>` — `weapon-longsword` | portrait 5:7 | yes: the same weapon card sits in every deck proficient with it. The `weapon-` prefix keeps it clear of spell ids. |

Orientation is decided by the card kind, never by how "active" the text sounds: feat cards are the passive, text-heavy ones and the deck renders them horizontal (`feat-card.module.css` swaps the poker dimensions). Everything else is a portrait card.

Level-1 scope of a batch run: spells listed under `cantrips` or `level1` in any `src/data/spells/<class>-spells.json`, every feat, every resource, every weapon.

## Steps

### 1. Resolve the card

Accept a name, an id, or `<class> <name>`. Trim a trailing `--dry-run` first.

1. Kebab-case the argument (lowercase, spaces → `-`). Look that key up, in order, in: spell files, feat arrays (`id`), resource arrays (`id`), weapon ids (also accept a `weapon-` prefix).
2. No id hit: case-insensitive match on `name` across all four kinds.
   - Exactly one hit → use it.
   - Several hits (`spellcasting` × 7 feats, `mana` × 9 resources, `weapon mastery` × 4 feats): if the argument starts with a class name (`rogue sneak attack`, `wizard spellcasting`), keep the hit from that class. Otherwise list the candidate ids and stop.
3. Still nothing: grep all four data sets for partial matches, list the near-miss ids as suggestions, and stop. Do not create an issue.

Report the resolved `kind`, `asset id` and, for feats and resources, the `class` (the file prefix).

### 2. Render the prompt

Fill `asset.template.prompt.md` (same folder as this file). The `SCENE` block comes first; orientation and visual style are separate inputs. Insert the prose of one `visual-style-*.md` file at `{{visual_style}}`, omitting its YAML `name` and `family` metadata. Keep `## COMPOSITION` and `## OUTPUT` from the common template, not from the style file. Numbered files are alternative wordings of one direction; do not concatenate variants. If no style is specified, use the sole unnumbered `visual-style-*.md` file to preserve existing prompts. If a direction is specified without a variant number, use its `-01.md` file; an explicit variant number selects that file.
The optional `archived: true` metadata marks styles that are less prominent in the app; they remain selectable here. Omit all metadata from the image prompt.

- `{{name}}` — verbatim from the JSON (`name`).
- `{{subtitle}}` — per kind:
  - spell: `<School> cantrip` when `level` is `0`, otherwise `<School> level N spell`.
  - feat: `<Class> level 1 class feature` (the `source` field says it: `Rogue Level 1`).
  - resource: `<Class> class resource`.
  - weapon: `<Proficiency> <range> weapon` (`Martial melee weapon`).
- `{{scene}}` — **2–3 sentences that a painter could act on**, in this order: SUBJECT (who or what), ACTION (the spell or feature happening, visibly), SETTING (one simple environment), LIGHT (where the light comes from and its colour). Concrete nouns only. No dice, numbers, rule words (Advantage, Bonus Action, saving throw, resistance, feet).
  - Spells usually already describe imagery: take the first 1–2 sentences of `description` and only add the missing SETTING/LIGHT beats.
  - Feats and resources are rules text; weapons are objects: translate the mechanic into what it *looks like*. `Sneak Attack` → a rogue mid-lunge from a dark alcove into the exposed back of a distracted foe, blade catching the only light. `Rage` → a barbarian mid-roar, veins of red-hot light, weapon raised, dust and embers around. `Greataxe` → one great axe swing carrying through two foes in a single arc (the weapon is the subject; its mastery can hint the action).
  - A resource token's painting is **its icon made epic**: the icon (`Resource.icon`, or the mana gem) is the central emblem, same silhouette and colour, painted as a real object in a simple setting. What the resource *does* belongs to the class action's painting (`Rage` action → the barbarian mid-roar). Add the extra note below and put the icon in the issue body as a reference image.
- `{{orientation}}` / `{{output}}` — by kind. Feat: `horizontal` and the landscape OUTPUT block from the template header (7:5, ≥ 1050 × 750 px, compose across the width). Every other kind: `vertical` and the portrait block (5:7, ≥ 750 × 1050 px). For a landscape feat, also write the `{{scene}}` so it reads left to right — subject on one side, what it acts on across the frame.
- `{{visual_style}}` — the selected style file's prose, verbatim. Do not include a second `## VISUAL STYLE` heading.
- `{{extra_note}}` — optional whole line. Spell with a `damage` field: `The visual centers on <damage.type joined with "/"> damage.` Weapon: `The weapon deals <damage.type> damage; its mastery is <Mastery>.` Resource token: `The whole painting is built around one central emblem that matches this card's icon — <emblem> (reference icon: <raw icon URL>). Keep its silhouette and colour so a player recognises the icon at a glance, but paint it as a real, epic object in the scene, never as a flat icon. This emblem is the only exception to the no-symbols rule below; still no text or numbers.` Every other case: remove the line (no blank placeholder).

Strip the HTML comment header from the output.

### 3. Show the prompt

Print the rendered prompt in a fenced code block, ready to paste into ChatGPT. Stop here on `--dry-run`.

### 4. Upsert the GitHub issue (idempotent)

Title, per kind — the class makes feat and resource titles unique:

| Kind | Title |
| --- | --- |
| spell | ``[asset]: `Fire Bolt` spell`` |
| feat | ``[asset]: `Sneak Attack` rogue feat`` |
| resource token | ``[asset]: `Rage` barbarian resource token`` (mana: ``[asset]: `Mana` resource token``) |
| class action | ``[asset]: `Rage` barbarian class action`` |
| weapon | ``[asset]: `Longsword` weapon`` |

Skip entirely (report "already delivered") when `public/art/<asset-id>.png` or `.jpg` exists.

Check for an existing issue, open or closed:

```sh
gh issue list --state all --label ASSET --search "[asset]: <name>" --json number,title,state
```

Match on the exact title.

- **Closed match:** the asset was delivered or dropped — report it, do not reopen.
- **No match:**

  ```sh
  gh issue create --title "<title>" --label ASSET --body "<body>"
  ```

- **Open match:** update instead of duplicating:

  ```sh
  gh issue edit <number> --body "<body>"
  ```

Issue body format:

```markdown
<!-- generated by /asset — do not edit by hand; re-run `/asset <asset-id>` to regenerate -->

## Asset ID

`<asset-id>`

## Card data snapshot

| Field | Value |
| --- | --- |
| Kind | <spell | feat | resource | weapon> |
| Name | <name> |
| <School / Class / Weapons> | <value> |
| <Level, spells only> | <level> |
| Orientation | <portrait 5:7 | landscape 7:5> |

## Image-generation prompt (paste into ChatGPT)

​```
<rendered prompt>
​```

## Acceptance criteria

- [ ] PR adds `public/art/<asset-id>.png` or `.jpg` (not WebP) — <5:7 portrait, ≥ 720 × 1008 px | 7:5 landscape, ≥ 1008 × 720 px>
- [ ] PR body references `Closes #<this issue number>`
```

### 5. Report

Print the issue URL and whether it was created, updated, skipped (closed) or already delivered.

## After the art lands — layered cutout (optional)

Not part of a `/asset` run: only when the user asks for layered art on a spell, weapon, class action or feat whose painting is already in `public/art/`.

1. `pnpm image:slice <painting> --preview` (PNG or JPEG) writes `<asset-id>.overlay.webp` beside the painting. macOS only, and it needs `brew install webp`. `--clean <px>` drops thin strands; `--force` replaces an existing cutout.
2. Add the asset id to `CUTOUTS` in `src/cards/card-art-overlay.component.tsx`.
3. If a spell's text box is taller than the standard one, add the id to `TALL_TEXT` in the same file.
4. Look at the card: the info bar's text must stay readable over the figure. The title bar protects its own text; add the id to `FULL_RISE` only if the figure fits in the gap between the name and the damage.

Which paintings suit it, and how the layers stack: `ARCHITECTURE.md` § *Art assets*.

## Batch mode — `/asset all [spells|feats|resources|masteries]`

1. Build the level-1 inventory (see *Card kinds*), deduplicated by asset id; restrict to one kind when given.
2. Print the inventory as a table (`asset id · kind · name · status`) with the count **before** touching GitHub. Status is one of `delivered` (PNG or JPEG exists), `open #N`, `closed #N`, `missing`. Fetch issue state once with `gh issue list --state all --label ASSET --limit 500 --json number,title,state` and match titles locally — do not query per card.
3. Run steps 2–5 for every `missing` card, and step 4's *update* path for every `open` one so it carries the current template. Never touch `delivered` or `closed` ones.
4. Finish with totals: created / updated / skipped / delivered.

Use `--dry-run` to get the inventory table and nothing else.
