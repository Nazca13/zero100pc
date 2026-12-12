"use client";

import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import styles from "./ui.module.css";

const SPRING = { type: "spring", stiffness: 420, damping: 34 };

// variant: "center" (dialog) | "sheet" (bottom sheet on mobile) | "side" (right drawer)
export default function Modal({ open, onClose, title, children, footer, variant = "center", width = 520, noPrint = true }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && onClose?.();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  const panelAnim =
    variant === "side"
      ? { initial: { x: "100%" }, animate: { x: 0 }, exit: { x: "100%" } }
      : { initial: { y: 36, opacity: 0, scale: 0.98 }, animate: { y: 0, opacity: 1, scale: 1 }, exit: { y: 36, opacity: 0, scale: 0.98 } };

  return (
    <AnimatePresence>
      {open && (
        <div className={`${styles.modalRoot} ${noPrint ? "no-print" : ""}`} data-variant={variant}>
          <motion.div
            className={styles.backdrop}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
          />
          <motion.div
            className={styles.panel}
            style={{ "--panel-w": `${width}px` }}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            transition={SPRING}
            {...panelAnim}
          >
            <header className={styles.panelHead}>
              <h2>{title}</h2>
              <button type="button" className={styles.iconBtn} onClick={onClose} aria-label="Tutup">
                <X size={18} strokeWidth={2} />
              </button>
            </header>
            <div className={styles.panelBody}>{children}</div>
            {footer && <footer className={styles.panelFoot}>{footer}</footer>}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
