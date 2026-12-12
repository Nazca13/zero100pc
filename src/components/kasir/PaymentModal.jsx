"use client";

import { useState } from "react";
import { Check, ImageOff, Printer } from "lucide-react";
import Modal from "@/components/ui/Modal";
import { ZONES } from "@/data/mockData";
import { formatDateTime, formatRupiah } from "@/lib/format";
import styles from "./kasir.module.css";

export default function PaymentModal({ order, onClose, onAccept, onReject }) {
  const [checked, setChecked] = useState(false);
  if (!order) return <Modal open={false} onClose={onClose} title="" />;
  const zone = ZONES.find((z) => z.id === order.zone);

  return (
    <Modal
      open
      onClose={onClose}
      title="Verifikasi Pembayaran QRIS"
      width={560}
      footer={
        <>
          <button type="button" className="btn btn-danger" onClick={() => onReject(order)}>
            Tolak
          </button>
          <button type="button" className="btn btn-primary" style={{ flex: 1 }} disabled={!checked} onClick={() => onAccept(order)}>
            <Printer size={18} strokeWidth={2} aria-hidden="true" /> Terima &amp; Cetak Struk
          </button>
        </>
      }
    >
      <div className={styles.payTop}>
        <div className={styles.payTable}>
          <small>Antar ke</small>
          <strong className="mono">{order.tableCode}</strong>
          <span>{zone?.label}</span>
        </div>
        <div className={styles.payMeta}>
          <span className="mono">{order.id}</span>
          <span>{formatDateTime(order.createdAt)}</span>
        </div>
      </div>

      <div className={styles.payAmount}>
        <span>Cek mutasi masuk senilai</span>
        <strong className="mono">{formatRupiah(order.total)}</strong>
        <small>
          Subtotal {formatRupiah(order.subtotal)}
          {order.serviceFee > 0 && ` + layanan ${formatRupiah(order.serviceFee)}`}
          {order.tax > 0 && ` + pajak ${formatRupiah(order.tax)}`}
          {order.uniqueCode > 0 && (
            <>
              {" "}+ kode unik <b className="mono">{formatRupiah(order.uniqueCode)}</b>
            </>
          )}
        </small>
      </div>

      <div className={styles.payGrid}>
        <div>
          <h3 className={styles.h3}>Rincian pesanan</h3>
          <ul className={styles.payItems}>
            {order.items.map((l, i) => (
              <li key={i}>
                <span className="mono">{l.qty}×</span>
                <span>
                  <strong>{l.name}</strong>
                  {l.variantLabel && <small>{l.variantLabel}</small>}
                  {l.note && <small className={styles.noteHi}>Catatan: {l.note}</small>}
                </span>
                <span className="mono">{formatRupiah(l.price * l.qty)}</span>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className={styles.h3}>Bukti transfer</h3>
          {order.proof ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img className={styles.proofImg} src={order.proof} alt="Bukti transfer pelanggan" />
          ) : (
            <div className={styles.noProof}>
              <ImageOff size={24} strokeWidth={1.5} aria-hidden="true" />
              <span>Pelanggan tidak melampirkan bukti. Cocokkan lewat kode unik di mutasi.</span>
            </div>
          )}
        </div>
      </div>

      <label className={styles.check}>
        <input type="checkbox" checked={checked} onChange={(e) => setChecked(e.target.checked)} />
        <span>
          <Check size={14} strokeWidth={3} aria-hidden="true" />
        </span>
        Saya sudah cek mutasi: <b className="mono">{formatRupiah(order.total)}</b> sudah masuk
      </label>
    </Modal>
  );
}
