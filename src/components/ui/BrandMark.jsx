"use client";

import { useState } from "react";
import { Zap } from "lucide-react";
import { usePosDemo } from "@/context/PosDemoContext";
import styles from "./ui.module.css";

// Logos wider than this are treated as a wordmark: shown whole, replacing the name text.
const WIDE_RATIO = 1.8;
const shapes = new Map();

export default function BrandMark({ size = 36, showName = true, sub = false }) {
  const { brand } = usePosDemo();
  const [, rerender] = useState(0);
  const url = brand.logoUrl;
  const wide = url ? shapes.get(url) : false;

  function onLoad(e) {
    const { naturalWidth: w, naturalHeight: h } = e.currentTarget;
    const isWide = h > 0 && w / h >= WIDE_RATIO;
    if (shapes.get(url) !== isWide) {
      shapes.set(url, isWide);
      rerender((n) => n + 1);
    }
  }

  if (url && wide !== false) {
    // Wordmark (or still measuring): no square tile, the logo carries the name.
    return (
      <span className={styles.brand} data-pending={wide === undefined || undefined}>
        <span className={styles.brandText}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className={styles.wordmark} src={url} alt={brand.name} onLoad={onLoad} style={{ height: showName ? size * 0.8 : size }} />
          {showName && sub && <span className={styles.brandSub}>{brand.tagline}</span>}
        </span>
      </span>
    );
  }

  return (
    <span className={styles.brand}>
      <span className={styles.logo} style={{ width: size, height: size }}>
        {url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={url} alt="" onLoad={onLoad} />
        ) : (
          <Zap size={size * 0.55} strokeWidth={2.5} aria-hidden="true" />
        )}
      </span>
      {showName && (
        <span className={styles.brandText}>
          <span className={styles.brandName}>{brand.name}</span>
          {sub && <span className={styles.brandSub}>{brand.tagline}</span>}
        </span>
      )}
    </span>
  );
}
