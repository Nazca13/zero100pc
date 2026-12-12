"use client";

import { useState } from "react";
import { Minus, NotebookPen, Plus } from "lucide-react";
import Modal from "@/components/ui/Modal";
import FoodArt from "@/components/ui/FoodArt";
import { defaultPicks, lineKey, priceOf, variantLabel } from "@/lib/menuUtils";
import { formatRupiah } from "@/lib/format";
import { usePosDemo } from "@/context/PosDemoContext";
import styles from "./order.module.css";

export default function ItemSheet({ item, open, onClose, onAdd }) {
  const { settings } = usePosDemo();
  const maxQty = Math.max(1, Number(settings.maxQtyPerItem) || 20);
  const [picks, setPicks] = useState(() => defaultPicks(item));
  const [note, setNote] = useState("");
  const [qty, setQty] = useState(1);

  const unit = priceOf(item, picks);
  const missing = (item.variants || []).some((g) => g.required && !picks[g.id]);

  function submit() {
    onAdd({
      key: lineKey(item.id, picks, note),
      menuId: item.id,
      name: item.name,
      price: unit,
      qty,
      picks,
      variantLabel: variantLabel(item, picks),
      note: note.trim(),
    });
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={item.name}
      variant="sheet"
      width={480}
      footer={
        <button type="button" className="btn btn-primary btn-block" onClick={submit} disabled={missing || !item.available}>
          Tambah ke Keranjang • {formatRupiah(unit * qty)}
        </button>
      }
    >
      <div className={styles.sheetHero}>
        {item.image && (
          <span className={styles.sheetArt}>
            <FoodArt item={item} />
          </span>
        )}
        <strong className="mono" style={{ fontSize: "1.1rem", color: "var(--brand-ink)" }}>
          {formatRupiah(item.price)}
        </strong>
        <p>{item.desc}</p>
      </div>

      {(item.variants || []).map((g) => (
        <fieldset key={g.id} className={styles.optGroup}>
          <legend>
            {g.label} {g.required && <span className="tag tag-brand">Wajib</span>}
          </legend>
          <div className={styles.opts}>
            {g.options.map((o) => (
              <button
                key={o.id}
                type="button"
                className="chip"
                aria-pressed={picks[g.id] === o.id}
                onClick={() => setPicks((p) => ({ ...p, [g.id]: o.id }))}
              >
                {o.label}
                {o.price > 0 && <span className="mono">+{formatRupiah(o.price).replace("Rp ", "")}</span>}
              </button>
            ))}
          </div>
        </fieldset>
      ))}

      {settings.allowNotes && (
        <div className="field">
          <label htmlFor="note">
            <NotebookPen size={13} strokeWidth={2} style={{ display: "inline", marginRight: 6 }} aria-hidden="true" />
            Catatan dapur
          </label>
          <textarea
            id="note"
            className="textarea"
            placeholder="Catatan dapur… (contoh: tanpa bawang, sambal dipisah)"
            value={note}
            maxLength={120}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>
      )}

      <div className={styles.qtyRow}>
        <span>Jumlah</span>
        <span className={styles.stepperLg}>
          <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Kurangi" disabled={qty <= 1}>
            <Minus size={16} strokeWidth={2.5} />
          </button>
          <b className="mono">{qty}</b>
          <button type="button" onClick={() => setQty((q) => Math.min(maxQty, q + 1))} aria-label="Tambah" disabled={qty >= maxQty}>
            <Plus size={16} strokeWidth={2.5} />
          </button>
        </span>
      </div>
    </Modal>
  );
}
