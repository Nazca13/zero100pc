"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { usePosDemo } from "@/context/PosDemoContext";
import styles from "./ui.module.css";

// Full-screen branded loader used as Suspense / hydration fallback.
export function PageLoader({ label = "Memuat…" }) {
  return (
    <div className={styles.pageLoader} role="status" aria-live="polite">
      <div className={styles.loadBar} aria-hidden="true">
        <span />
      </div>
      <p>{label}</p>
    </div>
  );
}

const STEPS = ["Menyambung ke dapur…", "Memuat menu & stok…", "Menyiapkan meja kamu…"];

// One-time-per-session intro splash with a progress bar.
export function Splash() {
  const { brand } = usePosDemo();
  const [show, setShow] = useState(false);
  const [step, setStep] = useState(0);

  /* eslint-disable react-hooks/set-state-in-effect -- session flag lives in sessionStorage */
  useEffect(() => {
    let seen = false;
    try {
      seen = window.sessionStorage.getItem("zero100.splash") === "1";
    } catch {
      seen = false;
    }
    if (seen) return;
    setShow(true);
    const t1 = setTimeout(() => setStep(1), 380);
    const t2 = setTimeout(() => setStep(2), 760);
    const t3 = setTimeout(() => {
      setShow(false);
      try {
        window.sessionStorage.setItem("zero100.splash", "1");
      } catch {
        // ignore
      }
    }, 1150);
    return () => [t1, t2, t3].forEach(clearTimeout);
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          className={styles.splash}
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.03 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        >
          {brand.logoUrl ? (
            <motion.img className={styles.splashLogo} src={brand.logoUrl} alt={brand.name} initial={{ opacity: 0, y: 14, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: "spring", stiffness: 300, damping: 26 }} />
          ) : (
            <h1 aria-label="ZERO100">
              {"ZERO100".split("").map((ch, i) => (
                <motion.span key={i} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 * i, type: "spring", stiffness: 420, damping: 30 }} data-hi={i >= 4 || undefined}>
                  {ch}
                </motion.span>
              ))}
            </h1>
          )}
          <div className={styles.bar}>
            <motion.span initial={{ width: "4%" }} animate={{ width: "100%" }} transition={{ duration: 1.05, ease: "easeInOut" }} />
          </div>
          <p>{STEPS[step]}</p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function Skeleton({ className = "", style }) {
  return <span className={`${styles.skeleton} ${className}`} style={style} aria-hidden="true" />;
}
