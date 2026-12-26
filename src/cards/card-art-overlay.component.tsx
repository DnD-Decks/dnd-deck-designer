import { useState } from "react";
import styles from "./card-art.module.css";

// made with `pnpm image:slice`; listed here so the other cards never ask for a missing file
const CUTOUTS = new Set([
  "bard-bardic-inspiration",
  "blade-ward",
  "eldritch-blast",
  "fighter-second-wind",
  "fire-bolt",
  "message",
  "sorcerer-innate-sorcery",
  "true-strike",
  "vicious-mockery",
  "weapon-glaive",
  "weapon-greatsword",
  "weapon-heavy-crossbow",
  "weapon-longbow",
]);

// these reach further into the text box, where nothing is written under them
const DEEP = new Set(["weapon-greatsword"]);

type Props = { assetId: string };

/** The painting's subject on its own layer. Render it last: it covers what comes before it. */
export function CardArtOverlay({ assetId }: Props) {
  const [missing, setMissing] = useState<string>();
  if (!CUTOUTS.has(assetId) || missing === assetId) return null;

  return (
    <img
      src={`/art/${assetId}.overlay.png`}
      alt=""
      aria-hidden="true"
      loading="lazy"
      decoding="async"
      className={`${styles.art} ${styles.overlay}`}
      data-cutout={DEEP.has(assetId) ? "deep" : "plain"}
      onError={() => setMissing(assetId)}
    />
  );
}
