"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, Info, TriangleAlert } from "lucide-react";
import { usePosDemo } from "@/context/PosDemoContext";
import styles from "./ui.module.css";

const ToastCtx = createContext(() => {});
let seq = 0;

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const push = useCallback((message, tone = "success") => {
    const id = ++seq;
    // A new toast replaces older ones so rapid adds don't pile up over the header; errors stick around.
    setItems((cur) => [...cur.filter((t) => t.tone === "error").slice(-1), { id, message, tone }]);
    setTimeout(() => setItems((cur) => cur.filter((t) => t.id !== id)), tone === "error" ? 4200 : 2400);
  }, []);
  const value = useMemo(() => push, [push]);
  // Server rejections (API mode) surface here, whichever screen triggered them.
  const { onEvent } = usePosDemo();
  useEffect(() => onEvent((e) => e.name === "api:error" && push(e.message, "error")), [onEvent, push]);
  const Icon = { success: CheckCircle2, error: TriangleAlert, info: Info };
  return (
    <ToastCtx.Provider value={value}>
      {children}
      <div className={`${styles.toasts} no-print`} aria-live="polite">
        <AnimatePresence>
          {items.map((t) => {
            const I = Icon[t.tone] || Info;
            return (
              <motion.div
                key={t.id}
                layout
                className={`${styles.toast} ${styles["tone_" + t.tone]}`}
                initial={{ opacity: 0, y: -18, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8, scale: 0.96 }}
                transition={{ type: "spring", stiffness: 420, damping: 32 }}
              >
                <I size={18} strokeWidth={2} aria-hidden="true" />
                <span>{t.message}</span>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastCtx.Provider>
  );
}

export function useToast() {
  return useContext(ToastCtx);
}
