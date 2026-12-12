"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import { motion } from "framer-motion";
import { ChevronLeft, Copy, ImagePlus, Lock, ReceiptText, ShoppingBag, TimerReset, TriangleAlert, X } from "lucide-react";
import { usePosDemo } from "@/context/PosDemoContext";
import { TENANT_SLUG, ZONES } from "@/data/mockData";
import { cartActions, useCart } from "@/lib/cartStore";
import { generateDynamicQRIS, QRIS_EXPIRY_SECONDS } from "@/lib/qrisAdapter";
import { api, isApiMode, toCartInput } from "@/lib/api";
import { fileToDataUrl } from "@/lib/image";
import { formatRupiah } from "@/lib/format";
import { computeTotals, isStoreOpen } from "@/lib/pricing";
import BrandMark from "@/components/ui/BrandMark";
import { PageLoader } from "@/components/ui/Loader";
import { useToast } from "@/components/ui/Toast";
import Tracker from "./Tracker";
import Flow from "./Flow";
import styles from "./checkout.module.css";

export default function Checkout({ tableCode }) {
  const { hydrated, tables } = usePosDemo();
  const cart = useCart(tableCode);
  if (!hydrated || !cart.ready) return <PageLoader label="Menyiapkan pembayaran…" />;
  const table = tables.find((t) => t.code === tableCode);
  return <Inner table={table} tableCode={tableCode} cart={cart} />;
}

function Header({ tableCode, zoneShort }) {
  return (
    <header className={styles.header}>
      <Link href={`/order/${TENANT_SLUG}/${tableCode}`} className={styles.back} aria-label="Kembali ke menu">
        <ChevronLeft size={20} strokeWidth={2} />
      </Link>
      <BrandMark size={32} />
      <span className={styles.pill}>
        <Lock size={12} strokeWidth={2.5} aria-hidden="true" />
        <span className="mono">{tableCode}</span>
        {zoneShort && <span className={styles.zone}>• {zoneShort}</span>}
      </span>
    </header>
  );
}

function Inner({ table, tableCode, cart }) {
  const { orders } = usePosDemo();
  const zoneShort = ZONES.find((z) => z.id === table?.zone)?.short;
  const order = cart.orderId ? orders.find((o) => o.id === cart.orderId) : null;

  return (
    <div className={styles.stage}>
      <div className={styles.phone}>
        <Header tableCode={tableCode} zoneShort={zoneShort} />
        {order ? (
          <Tracker order={order} tableCode={tableCode} />
        ) : cart.lines.length > 0 ? (
          <Pay tableCode={tableCode} cart={cart} />
        ) : (
          <div className={styles.emptyWrap}>
            <ShoppingBag size={40} strokeWidth={1.5} aria-hidden="true" />
            <h1>Belum ada pesanan</h1>
            <p>Keranjangmu kosong. Pilih menu dulu, lalu kembali ke sini untuk bayar.</p>
            <Link href={`/order/${TENANT_SLUG}/${tableCode}`} className="btn btn-primary">
              Pilih menu
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

function fmtTime(sec) {
  const s = Math.max(0, sec);
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

function Pay({ tableCode, cart }) {
  const { brand, menu, orderSeq, placeOrder, settings } = usePosDemo();
  const router = useRouter();
  const toast = useToast();
  const actions = useMemo(() => cartActions(tableCode), [tableCode]);
  const [now, setNow] = useState(() => Date.now());
  const [busy, setBusy] = useState(false);
  const fileRef = useRef(null);

  // Start the payment window + unique verification code once per checkout.
  // API mode: the server builds the session (unique code, QRIS payload, expiry) from the cart.
  const [sessionError, setSessionError] = useState("");
  useEffect(() => {
    if (cart.deadline) return;
    if (isApiMode) {
      let alive = true;
      api
        .checkout(TENANT_SLUG, toCartInput(tableCode, cart.lines))
        .then((sess) => {
          if (!alive) return;
          setSessionError("");
          actions.setCheckout({
            checkoutId: sess.checkoutId,
            deadline: Date.parse(sess.expiresAt),
            unique: sess.uniqueCode || 0,
            qrisPayload: sess.qrisPayload,
            serverTotal: sess.total,
          });
        })
        .catch((err) => alive && setSessionError(err.message));
      return () => {
        alive = false;
      };
    }
    const max = Math.max(1, Number(settings.uniqueMax) || 99);
    actions.setCheckout({
      deadline: Date.now() + (Number(settings.paymentWindowMin) || QRIS_EXPIRY_SECONDS / 60) * 60000,
      unique: settings.uniqueCode ? 1 + Math.floor(Math.random() * max) : 0,
    });
  }, [cart.deadline, cart.lines, tableCode, actions, settings.uniqueCode, settings.uniqueMax, settings.paymentWindowMin]);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const unique = cart.unique;
  const ready = cart.deadline > 0;
  const totals = computeTotals(cart.subtotal, settings, unique);
  const total = cart.serverTotal || totals.total;
  const remaining = ready ? Math.ceil((cart.deadline - now) / 1000) : 0;
  const expired = ready && remaining <= 0;
  const previewId = `${settings.orderPrefix || "Z100"}-${String(orderSeq + 1).padStart(4, "0")}`;
  const blocked = cart.lines.some((l) => !menu.find((m) => m.id === l.menuId)?.available);
  const closed = !isStoreOpen(settings, new Date(now));
  const needProof = settings.requireProof && !cart.proof;

  const qris = cart.qrisPayload
    ? { ok: true, payload: cart.qrisPayload, errors: [] }
    : ready && !isApiMode
      ? generateDynamicQRIS({ staticQrisString: brand.staticQris, amount: total, orderId: previewId })
      : sessionError
        ? { ok: false, payload: "", errors: [sessionError] }
        : null;

  async function onFile(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      actions.setCheckout({ proof: await fileToDataUrl(file) });
    } catch (err) {
      toast(err.message, "error");
    }
  }

  async function copyAmount() {
    try {
      await navigator.clipboard.writeText(String(total));
      toast(`Nominal ${formatRupiah(total)} disalin`, "success");
    } catch {
      toast("Salin manual: " + total, "info");
    }
  }

  async function confirmPaid() {
    if (busy || expired || blocked || closed || needProof) return;
    setBusy(true);
    try {
      const { id } = await placeOrder({
      tableCode,
      method: "QRIS",
      uniqueCode: unique,
      proof: cart.proof,
      checkoutId: cart.checkoutId,
      items: cart.lines.map((l) => ({
        menuId: l.menuId,
        name: l.name,
        qty: l.qty,
        price: l.price,
        variants: l.picks,
        variantLabel: l.variantLabel,
        note: l.note,
      })),
      });
      actions.setOrder(id);
    } catch (err) {
      toast(err.message || "Gagal mengirim pesanan. Coba lagi.", "error");
      setBusy(false);
    }
  }

  return (
    <motion.main className={styles.body} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ type: "spring", stiffness: 420, damping: 32 }}>
      <Flow step={3} />
      <h1 className={styles.title}>Bayar via QRIS</h1>

      <section className={`${styles.card} card`} aria-label="Ringkasan pesanan">
        <div className={styles.cardHead}>
          <ReceiptText size={16} strokeWidth={2} aria-hidden="true" /> Ringkasan pesanan
        </div>
        <ul className={styles.items}>
          {cart.lines.map((l) => (
            <li key={l.key}>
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
        <dl className={styles.sum}>
          <div>
            <dt>Subtotal</dt>
            <dd className="mono">{formatRupiah(cart.subtotal)}</dd>
          </div>
          {totals.service > 0 && (
            <div>
              <dt>Biaya layanan</dt>
              <dd className="mono">{formatRupiah(totals.service)}</dd>
            </div>
          )}
          {totals.tax > 0 && (
            <div>
              <dt>Pajak ({settings.taxPercent}%)</dt>
              <dd className="mono">{formatRupiah(totals.tax)}</dd>
            </div>
          )}
          {unique > 0 && (
            <div>
              <dt>Kode unik verifikasi</dt>
              <dd className="mono">+{formatRupiah(unique)}</dd>
            </div>
          )}
          <div className={styles.grand}>
            <dt>Total bayar</dt>
            <dd className="mono">{formatRupiah(total)}</dd>
          </div>
        </dl>
      </section>

      <section className={`${styles.card} card ${styles.qrCard}`} aria-label="QRIS dinamis">
        <div className={styles.qrTop}>
          <span className={`tag ${expired ? "tag-danger" : remaining < 120 ? "tag-warning" : "tag-brand"}`}>
            <TimerReset size={13} strokeWidth={2.5} aria-hidden="true" />
            <span className="mono">{expired ? "Kedaluwarsa" : fmtTime(remaining)}</span>
          </span>
          <span className={styles.qrBrand}>QRIS • {brand.name}</span>
        </div>

        <div className={`${styles.qrFrame} ${expired ? styles.qrExpired : ""}`}>
          {qris?.ok ? (
            <QRCodeSVG value={qris.payload} size={224} level="M" marginSize={0} bgColor="#ffffff" fgColor="#000000" title="QRIS dinamis" />
          ) : (
            <div className={styles.qrError}>
              <TriangleAlert size={28} aria-hidden="true" />
              <span>{qris ? qris.errors[0] : "Membuat QR…"}</span>
            </div>
          )}
          {expired && (
            <button type="button" className={`btn btn-primary ${styles.renew}`} onClick={() => actions.setCheckout({ deadline: 0, unique: 0 })}>
              Buat ulang QR
            </button>
          )}
        </div>

        <div className={styles.amount}>
          <span>Nominal sudah terisi otomatis</span>
          <strong className="mono">{formatRupiah(total)}</strong>
          <button type="button" className="btn btn-ghost btn-sm" onClick={copyAmount}>
            <Copy size={14} strokeWidth={2} aria-hidden="true" /> Salin nominal
          </button>
        </div>
        <p className={styles.help}>Buka m-Banking atau e-Wallet, pilih Scan QR, lalu bayar tepat sesuai nominal. Kode unik membantu kasir mencocokkan mutasi.</p>
      </section>

      <section className={`${styles.card} card`} aria-label="Bukti transfer">
        <div className={styles.cardHead}>
          <ImagePlus size={16} strokeWidth={2} aria-hidden="true" /> Bukti transfer <span className={`tag ${settings.requireProof ? "tag-warning" : "tag-muted"}`}>{settings.requireProof ? "Wajib" : "Opsional"}</span>
        </div>
        {cart.proof ? (
          <div className={styles.proof}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={cart.proof} alt="Pratinjau bukti transfer" />
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => actions.setCheckout({ proof: null })}>
              <X size={14} strokeWidth={2} aria-hidden="true" /> Hapus
            </button>
          </div>
        ) : (
          <button type="button" className={styles.drop} onClick={() => fileRef.current?.click()}>
            <ImagePlus size={22} strokeWidth={1.75} aria-hidden="true" />
            <span>Unggah tangkapan layar</span>
            <small>Mempercepat verifikasi kasir</small>
          </button>
        )}
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={onFile} />
      </section>

      {blocked && (
        <p className={styles.alert} role="alert" data-blocked>
          <TriangleAlert size={16} aria-hidden="true" /> Ada menu yang baru habis. Kembali ke menu dan hapus dari keranjang.
        </p>
      )}

      {closed && (
        <p className={styles.alert} role="alert">
          <TriangleAlert size={16} aria-hidden="true" /> {settings.closedMessage}
        </p>
      )}

      <div className={styles.cta}>
        <button type="button" className="btn btn-primary btn-block" onClick={confirmPaid} disabled={busy || expired || blocked || closed || needProof || !qris?.ok}>
          {needProof ? "Unggah bukti transfer dulu" : "Saya Sudah Bayar"}
        </button>
        <button type="button" className="btn btn-ghost btn-block" onClick={() => router.push(`/order/${TENANT_SLUG}/${tableCode}`)}>
          Ubah pesanan
        </button>
      </div>
    </motion.main>
  );
}
