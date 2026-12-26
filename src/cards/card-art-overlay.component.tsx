import { useState } from "react";
import styles from "./card-art.module.css";

// made with `pnpm image:slice`; listed here so the other cards never ask for a missing file
const CUTOUTS = new Set(["weapon-greatsword"]);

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
      onError={() => setMissing(assetId)}
    />
  );
}
