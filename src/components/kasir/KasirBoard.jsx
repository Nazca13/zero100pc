"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  BellRing, ChefHat, CircleDollarSign, ClipboardCheck, Clock3, Eye, LogOut, PackageX, Plus, Printer, ShieldCheck, Truck, Volume2, VolumeX, Wallet,
} from "lucide-react";
import RoleGate from "@/components/ui/RoleGate";
import BrandMark from "@/components/ui/BrandMark";
import { useToast } from "@/components/ui/Toast";
import { usePosDemo } from "@/context/PosDemoContext";
import { ORDER_STATUS, ZONES } from "@/data/mockData";
import { signOut } from "@/lib/auth";
import { audioReady, playChime, unlockAudio } from "@/lib/sound";
import { formatClock, formatRupiah } from "@/lib/format";
import PaymentModal from "./PaymentModal";
import RejectModal from "./RejectModal";
import ReceiptModal from "./ReceiptModal";
import ManualOrderModal from "./ManualOrderModal";
import StockDrawer from "./StockDrawer";
import ShiftModal from "./ShiftModal";
import styles from "./kasir.module.css";

const SPRING = { type: "spring", stiffness: 420, damping: 32 };

export default function KasirBoard() {
  return <RoleGate allow={["kasir", "owner"]}>{(user) => <Board user={user} />}</RoleGate>;
}

function ago(iso, now) {
  const m = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 60000));
  if (m < 1) return "baru saja";
  if (m < 60) return `${m} mnt lalu`;
  return `${Math.floor(m / 60)} jam lalu`;
}

function Board({ user }) {
  const { orders, hydrated, syncStatus, menu, settings, onEvent, setOrderStatus, cancelOrder, placeOrder } = usePosDemo();
  const toast = useToast();
  const [now, setNow] = useState(() => Date.now());
  const [muted, setMuted] = useState(false);
  const [audioOn, setAudioOn] = useState(() => audioReady());
  const [autoPrint, setAutoPrint] = useState(() => !!settings.autoPrint);
  const [alert, setAlert] = useState(null);
  const [payId, setPayId] = useState(null);
  const [rejectOrder, setRejectOrder] = useState(null);
  const [receipt, setReceipt] = useState(null);
  const [manualOpen, setManualOpen] = useState(false);
  const [stockOpen, setStockOpen] = useState(false);
  const [shiftOpen, setShiftOpen] = useState(false);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 20000);
    return () => clearInterval(t);
  }, []);

  // Browsers block audio until a gesture; unlock on the first interaction.
  useEffect(() => {
    const unlock = () => setAudioOn(unlockAudio());
    window.addEventListener("pointerdown", unlock, { once: true });
    return () => window.removeEventListener("pointerdown", unlock);
  }, []);

  useEffect(
    () =>
      onEvent((e) => {
        if (e.name === "order:placed" && e.method === "QRIS") {
          setAlert({ id: e.orderId, table: e.tableCode, total: e.total, at: Date.now() });
          if (!muted) playChime();
        }
      }),
    [onEvent, muted]
  );

  const pendingCount = orders.filter((o) => o.status === ORDER_STATUS.PENDING).length;
  useEffect(() => {
    if (!settings.soundRepeat || muted || pendingCount === 0) return;
    const t = setInterval(() => playChime(), 15000);
    return () => clearInterval(t);
  }, [settings.soundRepeat, muted, pendingCount]);

  useEffect(() => {
    if (!alert) return;
    const t = setTimeout(() => setAlert(null), 9000);
    return () => clearTimeout(t);
  }, [alert]);

  const board = useMemo(() => {
    const byOld = (a, b) => new Date(a.createdAt) - new Date(b.createdAt);
    const sod = new Date();
    sod.setHours(0, 0, 0, 0);
    const doneToday = orders
      .filter((o) => o.status === ORDER_STATUS.COMPLETED && new Date(o.updatedAt) >= sod)
      .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
      .slice(0, 6);
    return {
      pending: orders.filter((o) => o.status === ORDER_STATUS.PENDING).sort(byOld),
      preparing: orders.filter((o) => o.status === ORDER_STATUS.PREPARING).sort(byOld),
      delivering: orders.filter((o) => o.status === ORDER_STATUS.DELIVERING).sort(byOld),
      doneToday,
      revenue: orders
        .filter((o) => new Date(o.createdAt) >= sod && o.status !== ORDER_STATUS.CANCELLED && o.status !== ORDER_STATUS.PENDING)
        .reduce((s, o) => s + o.total, 0),
    };
  }, [orders]);

  const soldOut = menu.filter((m) => !m.available).length;
  const payOrder = orders.find((o) => o.id === payId) || null;

  function accept(order) {
    setOrderStatus(order.id, ORDER_STATUS.PREPARING, user.name);
    setPayId(null);
    setReceipt({ order: { ...order, status: ORDER_STATUS.PREPARING, handledBy: user.name }, auto: autoPrint });
    toast(`${order.tableCode} diterima, pesanan masuk dapur`, "success");
  }

  function reject(order, reason) {
    cancelOrder(order.id, reason, user.name);
    setRejectOrder(null);
    setPayId(null);
    toast(`${order.id} ditolak`, "info");
  }

  async function manual({ tableCode, items }) {
    try {
      const order = await placeOrder({ tableCode, items, method: "CASH", source: "KASIR", handledBy: user.name });
      setManualOpen(false);
      setReceipt({ auto: autoPrint, order });
      toast(`Order tunai ${tableCode} masuk dapur`, "success");
    } catch (err) {
      toast(err.message || "Order gagal disimpan", "error");
    }
  }

  async function logout() {
    await signOut();
  }

  function testSound() {
    const ok = unlockAudio();
    setAudioOn(ok);
    if (!ok || !playChime()) toast("Browser memblokir suara. Klik sekali lagi.", "error");
  }

  return (
    <div className={styles.page}>
      <header className={`${styles.top} no-print`}>
        <BrandMark size={34} sub />
        <span className={`${styles.sync} ${syncStatus === "live" ? styles.syncOn : ""}`} role="status">
          <span className={styles.syncDot} aria-hidden="true" />
          {syncStatus === "live" ? "Tersinkron" : "Offline"}
        </span>
        <div className={styles.topRight}>
          <div className={styles.toolGroup}>
            <button type="button" className={`${styles.iconTxt} ${audioOn ? "" : styles.attn}`} onClick={testSound} title="Tes suara notifikasi">
              <BellRing size={16} strokeWidth={2} aria-hidden="true" />
              <span>{audioOn ? "Tes suara" : "Aktifkan suara"}</span>
            </button>
            <button type="button" className={styles.iconBtn} onClick={() => setMuted((m) => !m)} aria-pressed={muted} aria-label={muted ? "Nyalakan suara" : "Bisukan suara"}>
              {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
            </button>
            <label className={styles.autoPrint}>
              <button type="button" role="switch" aria-checked={autoPrint} className="switch" onClick={() => setAutoPrint((a) => !a)} aria-label="Cetak otomatis" />
              <span>Auto-print</span>
            </label>
          </div>
          <button type="button" className={`btn btn-ghost btn-sm ${styles.stockBtn}`} onClick={() => setStockOpen(true)} aria-label="Kelola Stok Cepat">
            <PackageX size={16} strokeWidth={2} aria-hidden="true" /> <span className={styles.lbl}>Kelola stok</span>
            {soldOut > 0 && <span className="tag tag-danger">{soldOut}</span>}
          </button>
          <button type="button" className={`btn btn-ghost btn-sm ${styles.stockBtn}`} onClick={() => setShiftOpen(true)} aria-label="Tutup shift">
            <ClipboardCheck size={16} strokeWidth={2} aria-hidden="true" /> <span className={styles.lbl}>Tutup shift</span>
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => setManualOpen(true)} aria-label="Order Manual (Tunai)">
            <Plus size={16} strokeWidth={2.5} aria-hidden="true" /> <span className={styles.lbl}>Order tunai</span>
          </button>
          <span className={styles.user}>
            <span className={styles.avatar} title={user.name}>{user.name.slice(0, 1)}</span>
            <span className={styles.userTxt}>
              <strong>{user.name}</strong>
              <small>{user.role === "owner" ? "Owner" : "Kasir"}</small>
            </span>
            {user.role === "owner" && (
              <Link href="/admin" className={styles.iconBtn} aria-label="Buka dasbor Owner" title="Dasbor Owner">
                <ShieldCheck size={18} />
              </Link>
            )}
            <Link href="/login" onClick={logout} className={styles.iconBtn} aria-label="Keluar" title="Keluar">
              <LogOut size={18} />
            </Link>
          </span>
        </div>
      </header>

      <AnimatePresence>
        {alert && (
          <motion.div className={`${styles.alert} no-print`} initial={{ opacity: 0, y: -24, height: 0 }} animate={{ opacity: 1, y: 0, height: "auto" }} exit={{ opacity: 0, y: -12, height: 0 }} transition={SPRING}>
            <BellRing size={22} strokeWidth={2.25} aria-hidden="true" />
            <span>
              <strong>Pesanan baru dari {alert.table}</strong> • {formatRupiah(alert.total)} • cek mutasi lalu verifikasi
            </span>
            <button type="button" className="btn btn-sm" style={{ background: "var(--brand-on-primary)", color: "var(--brand-primary)" }} onClick={() => { setPayId(alert.id); setAlert(null); }}>
              Verifikasi sekarang
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <section className={`${styles.stats} no-print`} aria-label="Ringkasan shift">
        <Stat icon={Clock3} label="Perlu verifikasi" value={board.pending.length} tone={board.pending.length ? "warn" : ""} />
        <Stat icon={ChefHat} label="Sedang dimasak" value={board.preparing.length} />
        <Stat icon={Truck} label="Siap antar" value={board.delivering.length} />
        <Stat icon={CircleDollarSign} label="Omzet hari ini" value={formatRupiah(board.revenue)} mono />
      </section>

      {hydrated && (
        <section className={`${styles.activeStrip} no-print`} aria-label="Lokasi dengan pesanan aktif">
          <span className={styles.stripLabel}>Lokasi aktif</span>
          {[...board.pending, ...board.preparing, ...board.delivering].length === 0 && <span className={styles.stripEmpty}>Belum ada pesanan berjalan</span>}
          {[...board.pending, ...board.preparing, ...board.delivering].map((o) => (
            <button key={o.id} type="button" className={styles.stripItem} onClick={() => o.status === ORDER_STATUS.PENDING && setPayId(o.id)}>
              <span className={styles.stripCode}>{o.tableCode.replace(/^([A-Z]+)-0?/, (m, p) => p[0])}</span>
              <span className={styles.stripText}>
                <strong className="mono">{o.tableCode}</strong>
                <small>
                  {o.items.reduce((n, i) => n + i.qty, 0)} item •{" "}
                  {o.status === ORDER_STATUS.PENDING ? "Verifikasi" : o.status === ORDER_STATUS.PREPARING ? "Dapur" : "Diantar"}
                </small>
              </span>
              <span className={`tag ${o.status === ORDER_STATUS.PENDING ? "tag-warning" : o.status === ORDER_STATUS.PREPARING ? "tag-brand" : "tag-info"}`}>
                {o.status === ORDER_STATUS.PENDING ? "Baru" : o.status === ORDER_STATUS.PREPARING ? "Proses" : "Antar"}
              </span>
            </button>
          ))}
        </section>
      )}

      {!hydrated ? null : (
        <main className={`${styles.board} no-print`}>
          <Column title="Perlu Verifikasi" icon={Clock3} count={board.pending.length} tone="warn" empty="Tidak ada pesanan yang menunggu verifikasi.">
            {board.pending.map((o) => (
              <OrderCard key={o.id} o={o} now={now} urgent>
                <button type="button" className="btn btn-danger btn-sm" onClick={() => setRejectOrder(o)}>
                  Tolak
                </button>
                <button type="button" className="btn btn-primary" style={{ flex: 1 }} onClick={() => setPayId(o.id)}>
                  <Eye size={16} strokeWidth={2.25} aria-hidden="true" /> Cek Pembayaran
                </button>
              </OrderCard>
            ))}
          </Column>

          <Column title="Sedang Diproses" icon={ChefHat} count={board.preparing.length} tone="brand" empty="Dapur kosong. Menunggu pesanan masuk.">
            {board.preparing.map((o) => (
              <OrderCard key={o.id} o={o} now={now} checklist>
                <button type="button" className={styles.iconBtn} onClick={() => setReceipt({ order: o, auto: false })} aria-label={`Cetak ulang struk ${o.id}`} title="Cetak Ulang Struk">
                  <Printer size={18} />
                </button>
                <button type="button" className="btn btn-primary" style={{ flex: 1 }} onClick={() => { setOrderStatus(o.id, ORDER_STATUS.DELIVERING, user.name); toast(`${o.tableCode} siap diantar`, "success"); }}>
                  <Truck size={16} strokeWidth={2.25} aria-hidden="true" /> Siap Antar
                </button>
              </OrderCard>
            ))}
          </Column>

          <Column title="Siap Antar & Riwayat" icon={Truck} count={board.delivering.length} tone="info" empty="Belum ada pesanan untuk diantar.">
            {board.delivering.map((o) => (
              <OrderCard key={o.id} o={o} now={now} runner>
                <button type="button" className={styles.iconBtn} onClick={() => setReceipt({ order: o, auto: false })} aria-label={`Cetak ulang struk ${o.id}`} title="Cetak Ulang Struk">
                  <Printer size={18} />
                </button>
                <button type="button" className="btn btn-success" style={{ flex: 1 }} onClick={() => { setOrderStatus(o.id, ORDER_STATUS.COMPLETED, user.name); toast(`${o.tableCode} selesai diantar`, "success"); }}>
                  Selesai Diantar
                </button>
              </OrderCard>
            ))}
            {board.doneToday.length > 0 && <h3 className={styles.histTitle}>Selesai hari ini</h3>}
            {board.doneToday.map((o) => (
              <div key={o.id} className={styles.hist}>
                <span className="code-badge">{o.tableCode}</span>
                <span className="mono">{o.id}</span>
                <span className="mono">{formatRupiah(o.total)}</span>
                <span className={styles.histTime}>{formatClock(o.updatedAt)}</span>
              </div>
            ))}
          </Column>
        </main>
      )}

      <PaymentModal key={payOrder?.id || "none"} order={payOrder} onClose={() => setPayId(null)} onAccept={accept} onReject={setRejectOrder} />
      <RejectModal key={`r-${rejectOrder?.id || "none"}`} order={rejectOrder} onClose={() => setRejectOrder(null)} onConfirm={reject} />
      <ReceiptModal key={`p-${receipt?.order.id || "none"}`} order={receipt?.order || null} autoPrint={receipt?.auto} defaultWidth={settings.defaultPaper} actor={user.name} onClose={() => setReceipt(null)} />
      <ManualOrderModal open={manualOpen} onClose={() => setManualOpen(false)} onSubmit={manual} />
      <StockDrawer open={stockOpen} onClose={() => setStockOpen(false)} />
      <ShiftModal open={shiftOpen} onClose={() => setShiftOpen(false)} user={user} />
    </div>
  );
}

function Stat({ label, value, tone = "", mono = false }) {
  return (
    <div className={`${styles.stat} ${tone ? styles["stat_" + tone] : ""}`}>
      <span>{label}</span>
      <strong className={mono ? "mono" : ""}>{value}</strong>
    </div>
  );
}

function Column({ title, icon: Icon, count, tone, empty, children }) {
  const has = Array.isArray(children) ? children.flat().filter(Boolean).length > 0 : !!children;
  return (
    <section className={`${styles.col} ${styles["col_" + tone]}`} aria-label={title}>
      <header>
        <Icon size={16} strokeWidth={2.25} aria-hidden="true" />
        <h2>{title}</h2>
        <span className={styles.count}>{count}</span>
      </header>
      <div className={styles.colBody}>
        <AnimatePresence initial={false}>{children}</AnimatePresence>
        {!has && <div className="empty">{empty}</div>}
      </div>
    </section>
  );
}

function OrderCard({ o, now, urgent, checklist, runner, children }) {
  const zone = ZONES.find((z) => z.id === o.zone);
  const [done, setDone] = useState({});
  return (
    <motion.article
      layout
      initial={{ opacity: 0, x: -36, scale: 0.97 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      exit={{ opacity: 0, x: 36, scale: 0.97 }}
      transition={SPRING}
      className={`${styles.order} ${urgent ? styles.urgent : ""}`}
    >
      <div className={styles.orderHead}>
        <div className={styles.bigTable}>
          <strong className="mono">{o.tableCode}</strong>
          <span>{zone?.short}</span>
        </div>
        <div className={styles.orderMeta}>
          <span className="mono">{o.id}</span>
          <span className={styles.ago}>
            <Clock3 size={12} aria-hidden="true" /> {ago(o.createdAt, now)} • {formatClock(o.createdAt)}
          </span>
          <span className={`tag ${o.method === "CASH" ? "tag-success" : "tag-brand"}`}>
            {o.method === "CASH" ? <Wallet size={12} aria-hidden="true" /> : null}
            {o.method === "CASH" ? "Tunai" : "QRIS"}
          </span>
        </div>
        <strong className={`mono ${styles.orderTotal}`}>{formatRupiah(o.total)}</strong>
      </div>

      <ul className={styles.lines}>
        {o.items.map((l, i) => (
          <li key={i}>
            {checklist ? (
              <label className={styles.tick}>
                <input type="checkbox" checked={!!done[i]} onChange={(e) => setDone((d) => ({ ...d, [i]: e.target.checked }))} />
                <span aria-hidden="true" />
              </label>
            ) : null}
            <span className={`mono ${styles.lq}`}>{l.qty}×</span>
            <span className={`${styles.ln} ${done[i] ? styles.doneLine : ""}`}>
              <strong>{l.name}</strong>
              {l.variantLabel && <small>{l.variantLabel}</small>}
              {l.note && <small className={styles.noteHi}>Catatan: {l.note}</small>}
            </span>
          </li>
        ))}
      </ul>
      {runner && <p className={styles.runner}>Antar ke <strong className="mono">{o.tableCode}</strong> • {zone?.label}</p>}
      <div className={styles.actions}>{children}</div>
    </motion.article>
  );
}
