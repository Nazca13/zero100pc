"use client";

import { useMemo, useState } from "react";
import { Minus, Plus, Trash2 } from "lucide-react";
import Modal from "@/components/ui/Modal";
import FoodArt from "@/components/ui/FoodArt";
import { usePosDemo } from "@/context/PosDemoContext";
import { defaultPicks, lineKey, priceOf, variantLabel } from "@/lib/menuUtils";
import { formatRupiah } from "@/lib/format";
import styles from "./kasir.module.css";

export default function ManualOrderModal({ open, onClose, onSubmit }) {
  const { tables, menu } = usePosDemo();
  const [table, setTable] = useState(tables[0]?.code || "");
  const [q, setQ] = useState("");
  const [lines, setLines] = useState([]);
  const [picking, setPicking] = useState(null);
  const [cash, setCash] = useState("");

  const total = lines.reduce((s, l) => s + l.price * l.qty, 0);
  const received = Number(cash) || 0;
  const change = received - total;
  const shown = useMemo(() => menu.filter((m) => m.available && m.name.toLowerCase().includes(q.toLowerCase())), [menu, q]);

  function addLine(m, picks, note = "") {
    const key = lineKey(m.id, picks, note);
    setLines((cur) => {
      const found = cur.find((l) => l.key === key);
      if (found) return cur.map((l) => (l.key === key ? { ...l, qty: l.qty + 1 } : l));
      return [
        ...cur,
        { key, menuId: m.id, name: m.name, price: priceOf(m, picks), qty: 1, variants: picks, variantLabel: variantLabel(m, picks), note },
      ];
    });
  }

  function tap(m) {
    if (m.variants?.length) setPicking({ m, picks: defaultPicks(m), note: "" });
    else addLine(m, {});
  }

  function reset() {
    setLines([]);
    setCash("");
    setPicking(null);
    setQ("");
  }

  function submit() {
    onSubmit({
      tableCode: table,
      items: lines.map((l) => ({
        menuId: l.menuId,
        name: l.name,
        qty: l.qty,
        price: l.price,
        variants: l.variants,
        variantLabel: l.variantLabel,
        note: l.note,
      })),
    });
    reset();
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Order Manual (Tunai)"
      width={900}
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={reset} disabled={!lines.length}>
            Kosongkan
          </button>
          <button
            type="button"
            className="btn btn-primary"
            style={{ flex: 1 }}
            disabled={!lines.length || received < total}
            onClick={submit}
          >
            Simpan &amp; Cetak Struk • {formatRupiah(total)}
          </button>
        </>
      }
    >
      <div className={styles.manual}>
        <div>
          <div className={styles.manualTop}>
            <div className="field">
              <label htmlFor="mtable">Meja / ruangan</label>
              <select id="mtable" className="select" value={table} onChange={(e) => setTable(e.target.value)}>
                {tables.map((t) => (
                  <option key={t.code} value={t.code}>
                    {t.code}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="mq">Cari menu</label>
              <input id="mq" className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Mie, kopi…" />
            </div>
          </div>
          <ul className={styles.pickList}>
            {shown.map((m) => (
              <li key={m.id}>
                <button type="button" onClick={() => tap(m)}>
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
                  <span className={styles.pickName}>
                    <strong>{m.name}</strong>
                    <small className="mono">{formatRupiah(m.price)}</small>
                  </span>
                  <Plus size={18} strokeWidth={2.5} aria-hidden="true" />
                </button>
                {picking?.m.id === m.id && (
                  <div className={styles.picker}>
                    {m.variants.map((g) => (
                      <div key={g.id} className="field">
                        <label>{g.label}</label>
                        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                          {g.options.map((o) => (
                            <button
                              key={o.id}
                              type="button"
                              className="chip"
                              aria-pressed={picking.picks[g.id] === o.id}
                              onClick={() => setPicking((p) => ({ ...p, picks: { ...p.picks, [g.id]: o.id } }))}
                            >
                              {o.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                    <input
                      className="input"
                      placeholder="Catatan dapur (opsional)"
                      value={picking.note}
                      onChange={(e) => setPicking((p) => ({ ...p, note: e.target.value }))}
                    />
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => {
                        addLine(m, picking.picks, picking.note.trim());
                        setPicking(null);
                      }}
                    >
                      Tambahkan
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </div>

        <aside className={styles.bill}>
          <h3 className={styles.h3}>Pesanan • {table}</h3>
          {lines.length === 0 ? (
            <p className={styles.billEmpty}>Ketuk menu di kiri untuk menambah.</p>
          ) : (
            <ul>
              {lines.map((l) => (
                <li key={l.key}>
                  <span>
                    <strong>{l.name}</strong>
                    {l.variantLabel && <small>{l.variantLabel}</small>}
                    {l.note && <small className={styles.noteHi}>{l.note}</small>}
                  </span>
                  <span className={styles.billQty}>
                    <button
                      type="button"
                      aria-label="Kurangi"
                      onClick={() =>
                        setLines((cur) => cur.flatMap((x) => (x.key === l.key ? (x.qty > 1 ? [{ ...x, qty: x.qty - 1 }] : []) : [x])))
                      }
                    >
                      {l.qty > 1 ? <Minus size={14} /> : <Trash2 size={14} />}
                    </button>
                    <b className="mono">{l.qty}</b>
                    <button
                      type="button"
                      aria-label="Tambah"
                      onClick={() => setLines((cur) => cur.map((x) => (x.key === l.key ? { ...x, qty: x.qty + 1 } : x)))}
                    >
                      <Plus size={14} />
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          )}
          <div className={styles.billTotal}>
            <span>Total</span>
            <strong className="mono">{formatRupiah(total)}</strong>
          </div>
          <div className="field">
            <label htmlFor="cash">Uang diterima</label>
            <input
              id="cash"
              className="input mono"
              inputMode="numeric"
              value={cash}
              onChange={(e) => setCash(e.target.value.replace(/\D/g, ""))}
              placeholder="0"
            />
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              <button type="button" className="chip" onClick={() => setCash(String(total))} disabled={!total}>
                Uang pas
              </button>
              {[20000, 50000, 100000].map((v) => (
                <button key={v} type="button" className="chip" onClick={() => setCash(String(v))}>
                  {formatRupiah(v).replace("Rp ", "")}
                </button>
              ))}
            </div>
          </div>
          <div className={`${styles.change} ${change < 0 && received > 0 ? styles.changeBad : ""}`}>
            <span>{change < 0 ? "Kurang" : "Kembalian"}</span>
            <strong className="mono">{formatRupiah(Math.abs(received ? change : 0))}</strong>
          </div>
        </aside>
      </div>
    </Modal>
  );
}
