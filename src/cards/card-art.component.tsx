import { useState } from "react";
import { art } from "./card-art.manifest";
import styles from "./card-art.module.css";

type Props = {
  /** File name under public/art/, without extension — see ARCHITECTURE.md § Art assets. */
  assetId: string;
};

/**
 * Full-card background painting. The card's chrome sits on top of it.
 * Without a painting there is no image, so the card's colour wash shows
 * through — no broken-image glyph, no layout shift.
 */
export function CardArt({ assetId }: Props) {
  const [failed, setFailed] = useState<string>();
  const src = art.painting(assetId);
  if (!src || failed === src) return null;

  return (
    <img
      src={src}
      alt=""
      aria-hidden="true"
      loading="lazy"
      decoding="async"
      className={styles.art}
      onError={() => setFailed(src)}
    />
  );
}
