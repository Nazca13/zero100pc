"use client";

import { useEffect, useMemo } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Check, CircleX, ChefHat, PartyPopper, ShieldCheck, Truck } from "lucide-react";
import { usePosDemo } from "@/context/PosDemoContext";
import { ORDER_STATUS, TENANT_SLUG } from "@/data/mockData";
import { cartActions } from "@/lib/cartStore";
import { formatClock, formatRupiah } from "@/lib/format";
import { useToast } from "@/components/ui/Toast";
import styles from "./checkout.module.css";
import Flow from "./Flow";

const STAGE = {
  [ORDER_STATUS.PENDING]: 0,
  [ORDER_STATUS.PREPARING]: 1,
  [ORDER_STATUS.DELIVERING]: 2,
  [ORDER_STATUS.COMPLETED]: 3,
};

const MSG = {
  [ORDER_STATUS.PREPARING]: "Pembayaran diterima. Pesananmu sedang dimasak!",
  [ORDER_STATUS.DELIVERING]: "Pesananmu sedang diantar ke mejamu.",
  [ORDER_STATUS.COMPLETED]: "Selamat menikmati! Pesanan selesai.",
};

export default function Tracker({ order, tableCode }) {
  const { onEvent } = usePosDemo();
  const toast = useToast();
  const actions = useMemo(() => cartActions(tableCode), [tableCode]);
  const cancelled = order.status === ORDER_STATUS.CANCELLED;
  const stage = STAGE[order.status] ?? 0;

  useEffect(
    () =>
      onEvent((e) => {
        if (e.name === "order:status" && e.orderId === order.id) {
          if (MSG[e.status]) toast(MSG[e.status], "success");
          else if (e.status === ORDER_STATUS.CANCELLED) toast("Pesanan ditolak kasir", "error");
        }
      }),
    [onEvent, order.id, toast]
  );

  const steps = [
    { icon: ShieldCheck, title: "Menunggu Verifikasi Kasir", sub: "Kasir mengecek pembayaran QRIS-mu.", tone: "warn" },
    { icon: ChefHat, title: "Pesanan Diterima & Dimasak", sub: "Dapur sedang menyiapkan pesananmu.", tone: "brand" },
    { icon: Truck, title: `Sedang Diantar ke ${tableCode}`, sub: "Pelayan menuju lokasimu.", tone: "info" },
    { icon: PartyPopper, title: "Pesanan Selesai", sub: "Selamat menikmati!", tone: "ok" },
  ];

  return (
    <motion.main className={styles.body} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ type: "spring", stiffness: 420, damping: 32 }}>
      <Flow step={4} />
      <div className={styles.trackHead}>
        <div>
          <h1 className={styles.title}>{cancelled ? "Pesanan ditolak" : "Lacak pesanan"}</h1>
          <p className={styles.sub}>
            <span className="mono">{order.id}</span> • {formatClock(order.createdAt)} • <span className="mono">{formatRupiah(order.total)}</span>
          </p>
          {!cancelled && order.status !== ORDER_STATUS.COMPLETED && (
            <p className={styles.live}>
              <span aria-hidden="true" /> Status diperbarui otomatis
            </p>
          )}
        </div>
        <span className="code-badge">{tableCode}</span>
      </div>

      {cancelled ? (
        <section className={`${styles.card} card ${styles.cancelled}`}>
          <CircleX size={36} strokeWidth={1.5} aria-hidden="true" />
          <h2>Kasir tidak dapat memproses pesanan ini</h2>
          <p>Alasan: {order.voidReason || "Tidak disebutkan"}</p>
          <p className={styles.help}>Jika kamu sudah transfer, tunjukkan bukti bayar ke kasir untuk pengembalian dana.</p>
        </section>
      ) : (
        <ol className={`${styles.timeline} card`} aria-label="Status pesanan">
          {steps.map((s, i) => {
            const done = i < stage || order.status === ORDER_STATUS.COMPLETED;
            const active = i === stage && order.status !== ORDER_STATUS.COMPLETED;
            return (
              <li key={s.title} className={`${styles.step} ${styles["tone_" + s.tone]}`} data-state={done ? "done" : active ? "active" : "todo"}>
                <span className={styles.node}>
                  {active && <span className={styles.radar} aria-hidden="true" />}
                  {done ? <Check size={18} strokeWidth={3} aria-hidden="true" /> : <s.icon size={18} strokeWidth={2} aria-hidden="true" />}
                </span>
                <span className={styles.stepText}>
                  <strong>{s.title}</strong>
                  <small>{active || done ? s.sub : "Belum dimulai"}</small>
                </span>
                {active && <span className="mono">{formatClock(order.updatedAt)}</span>}
              </li>
            );
          })}
        </ol>
      )}

      <section className={`${styles.card} card`}>
        <div className={styles.cardHead}>Isi pesanan</div>
        <ul className={styles.items}>
          {order.items.map((l, i) => (
            <li key={i}>
              <span className={styles.qty}>{l.qty}×</span>
              <span className={styles.itemInfo}>
                <strong>{l.name}</strong>
                {l.variantLabel && <small>{l.variantLabel}</small>}
                {l.note && <small className={styles.note}>“{l.note}”</small>}
              </span>
              <span className="mono">{formatRupiah(l.price * l.qty)}</span>
            </li>
          ))}
        </ul>
      </section>

      <div className={styles.cta}>
        {(cancelled || order.status === ORDER_STATUS.COMPLETED) && (
          <Link href={`/order/${TENANT_SLUG}/${tableCode}`} className="btn btn-primary btn-block" onClick={() => actions.clearOrder()}>
            {cancelled ? "Pesan ulang" : "Pesan lagi"}
          </Link>
        )}
        {!cancelled && order.status !== ORDER_STATUS.COMPLETED && (
          <Link href={`/order/${TENANT_SLUG}/${tableCode}`} className="btn btn-ghost btn-block">
            Tambah pesanan lain
          </Link>
        )}
      </div>
    </motion.main>
  );
}
