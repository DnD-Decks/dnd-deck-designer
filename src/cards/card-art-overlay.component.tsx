import { useState } from "react";
import styles from "./card-art.module.css";

// made with `pnpm image:slice`; listed here so the other cards never ask for a missing file
const CUTOUTS = new Set([
  "bard-bardic-inspiration",
  "blade-ward",
  "charm-person",
  "chromatic-orb",
  "color-spray",
  "eldritch-blast",
  "fighter-fighting-style",
  "fighter-second-wind",
  "fire-bolt",
  "healing-word",
  "message",
  "minor-illusion",
  "paladin-lay-on-hands",
  "prestidigitation",
  "rogue-sneak-attack",
  "rogue-thieves-cant",
  "rogue-weapon-mastery",
  "sorcerer-innate-sorcery",
  "true-strike",
  "vicious-mockery",
  "weapon-glaive",
  "weapon-greatsword",
  "weapon-heavy-crossbow",
  "weapon-lance",
  "weapon-longbow",
  "wizard-arcane-recovery",
]);

// these reach further into the text box, where nothing is written under them
const DEEP = new Set(["weapon-greatsword"]);

// these cross the whole title bar, through the gap between the name and the damage
const FULL_RISE = new Set(["weapon-greatsword", "weapon-longbow"]);

// their text box is taller than the standard one, so the figure goes under it instead of fading at its edge
const TALL_TEXT = new Set(["chromatic-orb", "minor-illusion", "prestidigitation"]);

type Props = { assetId: string; underText?: boolean };

/** The painting's subject on its own layer. Render it last: it covers what comes before it. */
export function CardArtOverlay({ assetId, underText = TALL_TEXT.has(assetId) }: Props) {
  const [missing, setMissing] = useState<string>();
  if (!CUTOUTS.has(assetId) || missing === assetId) return null;

  return (
    <img
      src={`/art/${assetId}.overlay.webp`}
      alt=""
      aria-hidden="true"
      loading="lazy"
      decoding="async"
      className={`${styles.art} ${styles.overlay}`}
      data-cutout={DEEP.has(assetId) ? "deep" : "plain"}
      data-under-text={underText}
      data-rise={FULL_RISE.has(assetId) ? "full" : "edge"}
      onError={() => setMissing(assetId)}
    />
  );
}
