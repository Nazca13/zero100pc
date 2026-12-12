"use client";

import { useEffect, useState } from "react";
import { Printer } from "lucide-react";
import Modal from "@/components/ui/Modal";
import ThermalReceipt from "./ThermalReceipt";
import styles from "./kasir.module.css";

export default function ReceiptModal({ order, onClose, autoPrint = false, defaultWidth = 58 }) {
  const [width, setWidth] = useState(Number(defaultWidth) === 80 ? 80 : 58);

  useEffect(() => {
    if (!order || !autoPrint) return;
    const t = setTimeout(() => window.print(), 450);
    return () => clearTimeout(t);
  }, [order, autoPrint]);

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
          <button type="button" className="btn btn-primary" style={{ flex: 1 }} onClick={() => window.print()}>
            <Printer size={18} strokeWidth={2} aria-hidden="true" /> Cetak struk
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
      <div className={styles.paperStage}>{order && <ThermalReceipt order={order} width={width} />}</div>
    </Modal>
  );
}
