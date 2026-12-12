"use client";

import { Minus, Plus, ShoppingBag, TriangleAlert } from "lucide-react";
import FoodArt from "@/components/ui/FoodArt";
import { formatRupiah } from "@/lib/format";
import styles from "./order.module.css";

// Shared by the mobile cart sheet and the desktop order panel.
export default function CartLines({ cart, menu, actions }) {
  const find = (l) => menu.find((m) => m.id === l.menuId);
  const isOff = (l) => !find(l)?.available;

  if (cart.lines.length === 0) {
    return (
      <div className={styles.cartEmpty}>
        <ShoppingBag size={28} strokeWidth={1.5} aria-hidden="true" />
        <strong>Belum ada pesanan</strong>
        <span>Ketuk Tambah pada menu untuk mulai memesan.</span>
      </div>
    );
  }

  return (
    <ul className={styles.lines}>
      {cart.lines.some(isOff) && (
        <li className={styles.warn}>
          <TriangleAlert size={16} strokeWidth={2} aria-hidden="true" /> Ada menu yang baru saja habis. Hapus dulu untuk lanjut bayar.
        </li>
      )}
      {cart.lines.map((l) => {
        const m = find(l);
        return (
          <li key={l.key} className={styles.line}>
            {m?.image && (
              <span className={styles.lineThumb}>
                <FoodArt item={m} />
              </span>
            )}
            <div className={styles.lineInfo}>
              <strong>{l.name}</strong>
              {l.variantLabel && <small>{l.variantLabel}</small>}
              {l.note && <small className={styles.lineNote}>Catatan: {l.note}</small>}
              {isOff(l) && <span className="tag tag-danger">Stok habis</span>}
              <span className={styles.linePrice}>{formatRupiah(l.price * l.qty)}</span>
            </div>
            <span className={styles.stepperSm}>
              <button type="button" onClick={() => actions.setQty(l.key, l.qty - 1)} aria-label={`Kurangi ${l.name}`}>
                <Minus size={13} strokeWidth={2.5} />
              </button>
              <b>{l.qty}</b>
              <button type="button" onClick={() => actions.setQty(l.key, l.qty + 1)} aria-label={`Tambah ${l.name}`} disabled={isOff(l)}>
                <Plus size={13} strokeWidth={2.5} />
              </button>
            </span>
          </li>
        );
      })}
    </ul>
  );
}
