"use client";

import { useState } from "react";
import Modal from "@/components/ui/Modal";

const PRESETS = ["Nominal transfer tidak sesuai", "Pembayaran belum masuk", "Stok bahan habis", "Pelanggan membatalkan", "Salah nomor meja"];

export default function RejectModal({ order, onClose, onConfirm }) {
  const [reason, setReason] = useState("");
  return (
    <Modal
      open={!!order}
      onClose={onClose}
      title={order ? `Tolak ${order.id} • ${order.tableCode}` : "Tolak pesanan"}
      width={460}
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Batal
          </button>
          <button type="button" className="btn btn-danger" style={{ flex: 1 }} disabled={!reason.trim()} onClick={() => onConfirm(order, reason.trim())}>
            Tolak pesanan
          </button>
        </>
      }
    >
      <p style={{ color: "var(--text-secondary)", fontSize: "0.875rem", marginBottom: 12 }}>
        Alasan akan terlihat oleh pelanggan dan tercatat di audit log Owner.
      </p>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 14 }}>
        {PRESETS.map((p) => (
          <button key={p} type="button" className="chip" aria-pressed={reason === p} onClick={() => setReason(p)}>
            {p}
          </button>
        ))}
      </div>
      <div className="field">
        <label htmlFor="reason">Alasan penolakan</label>
        <textarea id="reason" className="textarea" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Tulis alasan…" />
      </div>
    </Modal>
  );
}
