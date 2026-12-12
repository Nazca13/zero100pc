"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import Modal from "@/components/ui/Modal";
import FoodArt from "@/components/ui/FoodArt";
import { usePosDemo } from "@/context/PosDemoContext";
import { useToast } from "@/components/ui/Toast";
import styles from "./kasir.module.css";

export default function StockDrawer({ open, onClose }) {
  const { menu, categories, toggleStock } = usePosDemo();
  const toast = useToast();
  const [q, setQ] = useState("");
  const off = menu.filter((m) => !m.available).length;

  function flip(m) {
    toggleStock(m.id);
    toast(m.available ? `${m.name} ditandai habis` : `${m.name} tersedia lagi`, m.available ? "info" : "success");
  }

  return (
    <Modal open={open} onClose={onClose} title={`Kelola Stok Cepat • ${off} habis`} variant="side" width={440}>
      <div className={styles.stockSearch}>
        <Search size={16} strokeWidth={2} aria-hidden="true" />
        <input className="input" placeholder="Cari menu…" aria-label="Cari menu" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      {categories.map((c) => {
        const list = menu.filter((m) => m.category === c && m.name.toLowerCase().includes(q.toLowerCase()));
        if (!list.length) return null;
        return (
          <section key={c} className={styles.stockGroup}>
            <h3>{c}</h3>
            {list.map((m) => (
              <div key={m.id} className={styles.stockRow}>
                {m.image ? (
                  <span className={styles.stockArt}>
                    <FoodArt item={m} />
                  </span>
                ) : (
                  <span className={styles.stockArt} data-mono>
                    {m.name
                      .split(" ")
                      .slice(0, 2)
                      .map((w) => w[0])
                      .join("")}
                  </span>
                )}
                <span className={styles.stockName}>
                  <strong>{m.name}</strong>
                  <small className={m.available ? styles.ok : styles.bad}>{m.available ? "Tersedia" : "Stok habis"}</small>
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={m.available}
                  aria-label={`Ketersediaan ${m.name}`}
                  className="switch"
                  onClick={() => flip(m)}
                />
              </div>
            ))}
          </section>
        );
      })}
    </Modal>
  );
}
