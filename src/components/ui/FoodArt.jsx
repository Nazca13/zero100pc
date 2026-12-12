"use client";

import { useState } from "react";
import styles from "./ui.module.css";

// Product photo that fades in once decoded, over a neutral placeholder tone.
export default function FoodArt({ item, className = "" }) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  return (
    <span className={`${styles.art} ${className}`} data-loaded={loaded || undefined}>
      {item.image && !failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={item.image} alt="" loading="lazy" decoding="async" onLoad={() => setLoaded(true)} onError={() => setFailed(true)} />
      ) : (
        <span className={styles.artFallback} aria-hidden="true">
          {(item.name || "?").slice(0, 1)}
        </span>
      )}
    </span>
  );
}
