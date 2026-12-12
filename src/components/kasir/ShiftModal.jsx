"use client";

import { useState } from "react";
import { CheckCircle2, Printer } from "lucide-react";
import Modal from "@/components/ui/Modal";
import { usePosDemo } from "@/context/PosDemoContext";
import { formatDateTime, formatRupiah } from "@/lib/format";
import { shiftRecord, shiftStart, summarizeShift } from "@/lib/shift";
import styles from "./kasir.module.css";

const toNumber = (v) => Number(String(v).replace(/\D/g, "")) || 0;

export default function ShiftModal({ open, onClose, user }) {
  const { orders, shifts, closeShift } = usePosDemo();
  const [opening, setOpening] = useState("200000");
  const [counted, setCounted] = useState("");
  const [note, setNote] = useState("");
  const [closed, setClosed] = useState(null);

  const from = shiftStart(shifts, user.name);
  const summary = summarizeShift(orders, user.name, from);
  const openingCash = toNumber(opening);
  const expected = openingCash + summary.cashTotal;
  const diff = counted === "" ? null : toNumber(counted) - expected;

  function close() {
    setClosed(null);
    setCounted("");
    setNote("");
    onClose();
  }

  function submit() {
    const record = shiftRecord({ by: user.name, openedAt: from, closedAt: new Date(), summary, openingCash, countedCash: toNumber(counted), note: note.trim() });
    closeShift(record);
    setClosed(record);
  }

  const shown = closed || { ...summary, openingCash, expectedCash: expected, countedCash: toNumber(counted), diff, openedAt: from.toISOString(), by: user.name };

  return (
    <Modal
      open={open}
      onClose={close}
      title={closed ? "Shift ditutup" : "Tutup shift"}
      width={520}
      noPrint={false}
      footer={
        closed ? (
          <>
            <button type="button" className="btn btn-ghost" onClick={close}>
              Selesai
            </button>
            <button type="button" className="btn btn-primary" style={{ flex: 1 }} onClick={() => window.print()}>
              <Printer size={18} strokeWidth={2} aria-hidden="true" /> Cetak rekap
            </button>
          </>
        ) : (
          <>
            <button type="button" className="btn btn-ghost" onClick={close}>
              Batal
            </button>
            <button type="button" className="btn btn-primary" style={{ flex: 1 }} disabled={counted === ""} onClick={submit}>
              Tutup shift & simpan rekap
            </button>
          </>
        )
      }
    >
      <div className={`${styles.shift} no-print`}>
        <p className={styles.shiftMeta}>
          {user.name} • sejak {formatDateTime(shown.openedAt)}
          {closed && <> • ditutup {formatDateTime(closed.closedAt)}</>}
        </p>

        <div className={styles.shiftGrid}>
          <Cell label="Order sukses" value={shown.orderCount} />
          <Cell label={`Tunai (${shown.cashCount})`} value={formatRupiah(shown.cashTotal)} mono />
          <Cell label={`QRIS (${shown.qrisCount})`} value={formatRupiah(shown.qrisTotal)} mono />
          <Cell label={`Void (${shown.voidCount})`} value={formatRupiah(shown.voidTotal)} mono tone={shown.voidCount ? "danger" : ""} />
          <Cell label="Struk dicetak" value={shown.printCount} />
          <Cell label="Cetak ulang" value={shown.reprintCount} tone={shown.reprintCount ? "warn" : ""} />
        </div>

        <div className={styles.drawer}>
          <h3 className={styles.h3}>Uang tunai di laci</h3>
          {closed ? null : (
            <div className={styles.drawerInputs}>
              <label className="field">
                <span className="label">Modal awal laci</span>
                <input className="input mono" inputMode="numeric" value={opening} onChange={(e) => setOpening(e.target.value)} />
              </label>
              <label className="field">
                <span className="label">Uang dihitung sekarang</span>
                <input className="input mono" inputMode="numeric" placeholder="Hitung uang di laci" value={counted} onChange={(e) => setCounted(e.target.value)} autoFocus />
              </label>
            </div>
          )}
          <dl className={styles.drawerSum}>
            <dt>Seharusnya (modal + tunai)</dt>
            <dd className="mono">{formatRupiah(shown.expectedCash)}</dd>
            <dt>Dihitung</dt>
            <dd className="mono">{shown.diff === null ? "-" : formatRupiah(shown.countedCash)}</dd>
            <dt>Selisih</dt>
            <dd className={`mono ${shown.diff < 0 ? styles.minus : shown.diff > 0 ? styles.plus : styles.even}`}>
              {shown.diff === null ? "-" : shown.diff === 0 ? "Pas" : `${shown.diff > 0 ? "+" : "−"}${formatRupiah(Math.abs(shown.diff))}`}
            </dd>
          </dl>
          {!closed && (
            <label className="field">
              <span className="label">Catatan (opsional)</span>
              <input className="input" placeholder="Misal: kembalian kurang Rp 5.000" value={note} onChange={(e) => setNote(e.target.value)} />
            </label>
          )}
        </div>

        {closed && (
          <p className={styles.shiftDone}>
            <CheckCircle2 size={16} aria-hidden="true" /> Rekap tersimpan dan bisa dilihat Owner di Ringkasan &amp; Laporan.
          </p>
        )}
      </div>

      {closed && <ShiftPaper s={closed} />}
    </Modal>
  );
}

function Cell({ label, value, mono, tone = "" }) {
  return (
    <div className={`${styles.shiftCell} ${tone ? styles["shiftCell_" + tone] : ""}`}>
      <span>{label}</span>
      <strong className={mono ? "mono" : ""}>{value}</strong>
    </div>
  );
}

// Thermal copy of the recap; only `.thermal-receipt` reaches the printer.
function ShiftPaper({ s }) {
  const { brand } = usePosDemo();
  const row = (k, v) => (
    <div style={{ display: "flex", justifyContent: "space-between" }}>
      <span>{k}</span>
      <span>{v}</span>
    </div>
  );
  const rule = <div style={{ borderTop: "1px dashed #000", margin: "5px 0" }} />;
  return (
    <div className={`thermal-receipt ${styles.screenHidden}`} data-width={58}>
      <div style={{ textAlign: "center", fontWeight: 700 }}>{brand.name}</div>
      <div style={{ textAlign: "center" }}>REKAP TUTUP SHIFT</div>
      {rule}
      <div>Kasir : {s.by}</div>
      <div>Buka  : {formatDateTime(s.openedAt)}</div>
      <div>Tutup : {formatDateTime(s.closedAt)}</div>
      {rule}
      {row(`Order sukses`, s.orderCount)}
      {row(`Tunai (${s.cashCount})`, formatRupiah(s.cashTotal))}
      {row(`QRIS (${s.qrisCount})`, formatRupiah(s.qrisTotal))}
      {row(`Void (${s.voidCount})`, formatRupiah(s.voidTotal))}
      {row("Struk dicetak", s.printCount)}
      {row("Cetak ulang", s.reprintCount)}
      {rule}
      {row("Modal awal", formatRupiah(s.openingCash))}
      {row("Seharusnya", formatRupiah(s.expectedCash))}
      {row("Dihitung", formatRupiah(s.countedCash))}
      <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 700 }}>
        <span>SELISIH</span>
        <span>{s.diff === 0 ? "PAS" : `${s.diff > 0 ? "+" : "-"}${formatRupiah(Math.abs(s.diff))}`}</span>
      </div>
      {s.note && <div>Catatan: {s.note}</div>}
      {rule}
      <div style={{ textAlign: "center", marginTop: 12 }}>(tanda tangan kasir)</div>
    </div>
  );
}
