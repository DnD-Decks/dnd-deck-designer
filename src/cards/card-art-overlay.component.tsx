import { useState } from "react";
import { art } from "./card-art.manifest";
import styles from "./card-art.module.css";

// these reach further into the text box, where nothing is written under them
const DEEP = new Set(["weapon-greatsword"]);

// these cross the whole title bar, through the gap between the name and the damage
const FULL_RISE = new Set(["weapon-greatsword", "weapon-longbow"]);

// their text box is taller than the standard one, so the figure goes under it instead of fading at its edge
const TALL_TEXT = new Set(["chromatic-orb", "minor-illusion", "prestidigitation"]);

type Props = { assetId: string; underText?: boolean };

/** The painting's subject on its own layer. Render it last: it covers what comes before it. */
export function CardArtOverlay({ assetId, underText = TALL_TEXT.has(assetId) }: Props) {
  const [failed, setFailed] = useState<string>();
  const src = art.cutout(assetId);
  if (!src || failed === src) return null;

  return (
    <img
      src={src}
      alt=""
      aria-hidden="true"
      loading="lazy"
      decoding="async"
      className={`${styles.art} ${styles.overlay}`}
      data-cutout={DEEP.has(assetId) ? "deep" : "plain"}
      data-under-text={underText}
      data-rise={FULL_RISE.has(assetId) ? "full" : "edge"}
      onError={() => setFailed(src)}
    />
  );
}
