"use client";

import { Zap } from "lucide-react";
import { usePosDemo } from "@/context/PosDemoContext";
import styles from "./ui.module.css";

export default function BrandMark({ size = 36, showName = true, sub = false }) {
  const { brand } = usePosDemo();
  return (
    <span className={styles.brand}>
      <span className={styles.logo} style={{ width: size, height: size }}>
        {brand.logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={brand.logoUrl} alt="" />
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
