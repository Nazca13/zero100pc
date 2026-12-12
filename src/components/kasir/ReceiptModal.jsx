"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Printer } from "lucide-react";
import Modal from "@/components/ui/Modal";
import { usePosDemo } from "@/context/PosDemoContext";
import { formatDateTime } from "@/lib/format";
import ThermalReceipt from "./ThermalReceipt";
import styles from "./kasir.module.css";

export default function ReceiptModal({ order, onClose, autoPrint = false, defaultWidth = 58, actor = "" }) {
  const { orders, logPrint } = usePosDemo();
  const [width, setWidth] = useState(Number(defaultWidth) === 80 ? 80 : 58);
  // The number on paper is frozen while the print dialog is open, so logging the print doesn't bump it.
  const [frozenNo, setFrozenNo] = useState(null);
  const printed = useRef(false);

  // Callers may hold a snapshot; the print log lives on the stored order.
  const prints = orders.find((o) => o.id === order?.id)?.prints || order?.prints || [];
  const printNo = frozenNo ?? prints.length + 1;

  const print = useCallback(() => {
    if (!order) return;
    setFrozenNo(prints.length + 1);
    logPrint(order.id, actor);
    setTimeout(() => window.print(), 80);
  }, [order, prints.length, logPrint, actor]);

  useEffect(() => {
    const done = () => setFrozenNo(null);
    window.addEventListener("afterprint", done);
    return () => window.removeEventListener("afterprint", done);
  }, []);

  useEffect(() => {
    if (!order || !autoPrint || printed.current) return;
    printed.current = true;
    const t = setTimeout(print, 450);
    return () => clearTimeout(t);
  }, [order, autoPrint, print]);

  return (
    <Modal
      open={!!order}
      onClose={onClose}
      title={order ? `Struk ${order.id}` : "Struk"}
      width={440}
      noPrint={false}
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Tutup
          </button>
          <button type="button" className="btn btn-primary" style={{ flex: 1 }} onClick={print}>
            <Printer size={18} strokeWidth={2} aria-hidden="true" /> {prints.length ? "Cetak ulang (salinan)" : "Cetak struk"}
          </button>
        </>
      }
    >
      <div className={styles.paperTabs} role="group" aria-label="Lebar kertas">
        {[58, 80].map((w) => (
          <button key={w} type="button" className="chip" aria-pressed={width === w} onClick={() => setWidth(w)}>
            {w}mm
          </button>
        ))}
      </div>
      {prints.length > 0 && (
        <p className={`${styles.reprintNote} no-print`}>
          Struk ini sudah dicetak {prints.length}×. Cetak lagi akan ditandai SALINAN KE-{prints.length} dan tercatat di audit Owner.
        </p>
      )}
      <div className={styles.paperStage}>{order && <ThermalReceipt order={order} width={width} printNo={printNo} />}</div>
      <div className={`${styles.printLog} no-print`}>
        <strong>Riwayat cetak</strong>
        {prints.length === 0 ? (
          <span>Belum pernah dicetak.</span>
        ) : (
          <ol>
            {prints.map((p, i) => (
              <li key={i}>
                <span className={`tag ${i === 0 ? "tag-muted" : "tag-warning"}`}>{i === 0 ? "Asli" : `Salinan ${i}`}</span>
                <span>{formatDateTime(p.at)}</span>
                <span>{p.by}</span>
              </li>
            ))}
          </ol>
        )}
      </div>
    </Modal>
  );
}
