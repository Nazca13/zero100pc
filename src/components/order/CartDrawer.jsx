"use client";

import { useRouter } from "next/navigation";
import Modal from "@/components/ui/Modal";
import { TENANT_SLUG } from "@/data/mockData";
import { formatRupiah } from "@/lib/format";
import { usePosDemo } from "@/context/PosDemoContext";
import { computeTotals, isStoreOpen } from "@/lib/pricing";
import CartLines from "./CartLines";
import styles from "./order.module.css";

export function CartSummary({ tableCode, cart, menu }) {
  const router = useRouter();
  const { settings } = usePosDemo();
  const blocked = cart.lines.some((l) => !menu.find((m) => m.id === l.menuId)?.available);
  const t = computeTotals(cart.subtotal, settings);
  const short = Math.max(0, (Number(settings.minOrder) || 0) - cart.subtotal);
  const closed = !isStoreOpen(settings);
  return (
    <div className={styles.cartFoot}>
      <div className={styles.sumRow}>
        <span>Subtotal ({cart.count} item)</span>
        <strong className="mono">{formatRupiah(cart.subtotal)}</strong>
      </div>
      <div className={styles.sumRow}>
        <span>Biaya layanan</span>
        <strong>{t.service ? <span className="mono">{formatRupiah(t.service)}</span> : "Gratis"}</strong>
      </div>
      {t.tax > 0 && (
        <div className={styles.sumRow}>
          <span>Pajak ({settings.taxPercent}%)</span>
          <strong className="mono">{formatRupiah(t.tax)}</strong>
        </div>
      )}
      {cart.count > 0 && short > 0 && <p className={styles.minNote}>Tambah {formatRupiah(short)} lagi untuk mencapai minimum pesanan.</p>}
      <button
        type="button"
        className={`btn btn-primary btn-block ${styles.payBtn}`}
        disabled={cart.count === 0 || blocked || short > 0 || closed}
        onClick={() => router.push(`/order/${TENANT_SLUG}/${tableCode}/checkout`)}
      >
        {closed ? "Toko sedang tutup" : "Bayar via QRIS"}
        <span className="mono">{formatRupiah(t.total)}</span>
      </button>
    </div>
  );
}

export default function CartDrawer({ open, onClose, tableCode, cart, menu, actions }) {
  return (
    <Modal open={open} onClose={onClose} title={`Pesanan • ${tableCode}`} variant="sheet" width={480} footer={<CartSummary tableCode={tableCode} cart={cart} menu={menu} />}>
      <CartLines cart={cart} menu={menu} actions={actions} />
    </Modal>
  );
}
