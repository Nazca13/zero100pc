"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Banknote, CircleDollarSign, Download, FileSpreadsheet, FileText, Flame, QrCode, Search, ShieldAlert, TrendingUp } from "lucide-react";
import { usePosDemo } from "@/context/PosDemoContext";
import { ORDER_STATUS, ZONES } from "@/data/mockData";
import { bestSellers, dateInputValue, exportCsv, exportXlsx, inRange, perDay, perHour, startOfDay, summarize } from "@/lib/report";
import { formatDateTime, formatRupiah } from "@/lib/format";
import { useToast } from "@/components/ui/Toast";
import styles from "./admin.module.css";

const PRESETS = [
  { id: "today", label: "Hari ini", days: 0 },
  { id: "7d", label: "7 hari", days: 6 },
  { id: "14d", label: "14 hari", days: 13 },
  { id: "custom", label: "Pilih tanggal" },
];

const STATUS_TAG = {
  [ORDER_STATUS.COMPLETED]: ["tag-success", "Selesai"],
  [ORDER_STATUS.PREPARING]: ["tag-brand", "Dimasak"],
  [ORDER_STATUS.DELIVERING]: ["tag-info", "Diantar"],
  [ORDER_STATUS.CANCELLED]: ["tag-danger", "Dibatalkan"],
};

export default function Overview() {
  const { orders, brand } = usePosDemo();
  const toast = useToast();
  const [preset, setPreset] = useState("7d");
  const [custom, setCustom] = useState(() => ({ from: dateInputValue(Date.now() - 6 * 86400000), to: dateInputValue(Date.now()) }));
  const [method, setMethod] = useState("ALL");
  const [status, setStatus] = useState("ALL");
  const [q, setQ] = useState("");
  const [limit, setLimit] = useState(15);
  const [busy, setBusy] = useState("");
  const [todayMs] = useState(() => startOfDay(Date.now()).getTime());

  const { from, to } = useMemo(() => {
    const today = new Date(todayMs);
    if (preset === "custom") {
      const f = new Date(custom.from + "T00:00:00");
      const t = new Date(custom.to + "T00:00:00");
      return { from: f <= t ? f : t, to: f <= t ? t : f };
    }
    const days = PRESETS.find((p) => p.id === preset).days;
    return { from: new Date(today.getTime() - days * 86400000), to: today };
  }, [preset, custom, todayMs]);

  const ranged = useMemo(() => inRange(orders, from, to), [orders, from, to]);
  const s = useMemo(() => summarize(ranged), [ranged]);
  const days = useMemo(() => perDay(ranged, from, to), [ranged, from, to]);
  const hours = useMemo(() => perHour(ranged), [ranged]);
  const best = useMemo(() => bestSellers(ranged, 6), [ranged]);
  const voids = ranged.filter((o) => o.status === ORDER_STATUS.CANCELLED);

  const rows = ranged.filter(
    (o) =>
      (method === "ALL" || o.method === method) &&
      (status === "ALL" || o.status === status) &&
      (!q.trim() || `${o.id} ${o.tableCode} ${o.handledBy}`.toLowerCase().includes(q.trim().toLowerCase()))
  );

  const maxDay = Math.max(1, ...days.map((d) => d.total));
  const maxHour = Math.max(1, ...hours.map((h) => h.count));
  const peak = hours.reduce((a, b) => (b.count > a.count ? b : a), hours[0]);
  const maxBest = Math.max(1, ...best.map((b) => b.qty));
  const qrisShare = s.net ? Math.round((s.qrisTotal / s.net) * 100) : 0;

  async function run(kind) {
    setBusy(kind);
    try {
      const sorted = [...ranged].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
      if (kind === "xlsx") await exportXlsx({ orders: sorted, from, to, brandName: brand.name });
      else await exportCsv({ orders: sorted, from, to });
      toast(kind === "xlsx" ? "Laporan Excel diunduh" : "File CSV diunduh", "success");
    } catch {
      toast("Gagal membuat file laporan", "error");
    }
    setBusy("");
  }

  return (
    <div className={styles.stack}>
      <section className={styles.toolbar}>
        <div className={styles.seg} role="group" aria-label="Rentang laporan">
          {PRESETS.map((p) => (
            <button key={p.id} type="button" className="chip" aria-pressed={preset === p.id} onClick={() => setPreset(p.id)}>
              {p.label}
            </button>
          ))}
        </div>
        {preset === "custom" && (
          <div className={styles.dates}>
            <input type="date" className="input" aria-label="Dari tanggal" value={custom.from} max={custom.to} onChange={(e) => setCustom((c) => ({ ...c, from: e.target.value }))} />
            <span>s/d</span>
            <input type="date" className="input" aria-label="Sampai tanggal" value={custom.to} min={custom.from} onChange={(e) => setCustom((c) => ({ ...c, to: e.target.value }))} />
          </div>
        )}
        <div className={styles.exports}>
          <button type="button" className="btn btn-primary btn-sm" disabled={!!busy || !ranged.length} onClick={() => run("xlsx")}>
            <FileSpreadsheet size={16} strokeWidth={2} aria-hidden="true" /> Export Excel (.xlsx)
          </button>
          <button type="button" className="btn btn-ghost btn-sm" disabled={!!busy || !ranged.length} onClick={() => run("csv")}>
            <FileText size={16} strokeWidth={2} aria-hidden="true" /> Export CSV
          </button>
        </div>
      </section>

      <section className={styles.kpis} aria-label="Ringkasan keuangan">
        <Kpi icon={CircleDollarSign} label="Omzet bersih" value={formatRupiah(s.net)} sub={`Kotor ${formatRupiah(s.gross)} • ${s.successCount} transaksi`} hero />
        <Kpi icon={QrCode} label="QRIS dinamis" value={formatRupiah(s.qrisTotal)} sub={`${s.qrisCount} transaksi • ${qrisShare}% omzet`} />
        <Kpi icon={Banknote} label="Tunai manual" value={formatRupiah(s.cashTotal)} sub={`${s.cashCount} transaksi`} />
        <Kpi icon={ShieldAlert} label="Pesanan batal (void)" value={String(s.voidCount)} sub={`Senilai ${formatRupiah(s.voidTotal)}`} tone="danger" />
      </section>

      <section className={styles.charts}>
        <div className={`${styles.panel} card`}>
          <header>
            <h2>
              <TrendingUp size={16} aria-hidden="true" /> Omzet per hari
            </h2>
            <span className="mono">rata-rata {formatRupiah(s.average)} / transaksi</span>
          </header>
          <div className={styles.bars} role="img" aria-label="Grafik omzet harian">
            {days.map((d, i) => (
              <div key={d.key} className={styles.barCol} title={`${d.key}: ${formatRupiah(d.total)} (${d.count} transaksi)`}>
                <motion.span className={styles.bar} initial={{ height: 0 }} animate={{ height: `${(d.total / maxDay) * 100}%` }} transition={{ type: "spring", stiffness: 260, damping: 28, delay: i * 0.02 }} />
                <small>{d.key.slice(8)}</small>
              </div>
            ))}
          </div>
        </div>

        <div className={`${styles.panel} card`}>
          <header>
            <h2>
              <Flame size={16} aria-hidden="true" /> Jam ramai
            </h2>
            <span className="mono">puncak {String(peak.h).padStart(2, "0")}:00</span>
          </header>
          <div className={styles.bars} role="img" aria-label="Distribusi jam sibuk">
            {hours.map((h, i) => (
              <div key={h.h} className={styles.barCol} title={`${String(h.h).padStart(2, "0")}:00 • ${h.count} order`}>
                <motion.span className={`${styles.bar} ${h.h === peak.h && h.count > 0 ? styles.barPeak : styles.barSoft}`} initial={{ height: 0 }} animate={{ height: `${(h.count / maxHour) * 100}%` }} transition={{ type: "spring", stiffness: 260, damping: 28, delay: i * 0.015 }} />
                <small>{h.h % 3 === 0 ? String(h.h).padStart(2, "0") : ""}</small>
              </div>
            ))}
          </div>
        </div>

        <div className={`${styles.panel} card`}>
          <header>
            <h2>Menu terlaris</h2>
            <span className="mono">{best.reduce((a, b) => a + b.qty, 0)} porsi</span>
          </header>
          <ol className={styles.rank}>
            {best.map((b, i) => (
              <li key={b.name}>
                <span className={styles.rankNo}>{i + 1}</span>
                <span className={styles.rankInfo}>
                  <strong>{b.name}</strong>
                  <span className={styles.rankBar}>
                    <motion.i initial={{ width: 0 }} animate={{ width: `${(b.qty / maxBest) * 100}%` }} transition={{ type: "spring", stiffness: 240, damping: 28 }} />
                  </span>
                </span>
                <span className="mono">{b.qty}×</span>
              </li>
            ))}
            {!best.length && <li className="empty">Belum ada penjualan pada rentang ini.</li>}
          </ol>
        </div>
      </section>

      <section className={`${styles.panel} card`}>
        <header className={styles.tableHead}>
          <h2>
            <Download size={16} aria-hidden="true" /> Riwayat transaksi <span className="tag tag-muted">{rows.length}</span>
          </h2>
          <div className={styles.filters}>
            <div className={styles.search}>
              <Search size={15} aria-hidden="true" />
              <input className="input" placeholder="Cari order / meja / kasir" aria-label="Cari transaksi" value={q} onChange={(e) => { setQ(e.target.value); setLimit(15); }} />
            </div>
            <select className="select" aria-label="Filter metode" value={method} onChange={(e) => setMethod(e.target.value)}>
              <option value="ALL">Semua metode</option>
              <option value="QRIS">QRIS</option>
              <option value="CASH">Tunai</option>
            </select>
            <select className="select" aria-label="Filter status" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="ALL">Semua status</option>
              <option value={ORDER_STATUS.COMPLETED}>Selesai</option>
              <option value={ORDER_STATUS.PREPARING}>Dimasak</option>
              <option value={ORDER_STATUS.DELIVERING}>Diantar</option>
              <option value={ORDER_STATUS.CANCELLED}>Dibatalkan</option>
            </select>
          </div>
        </header>
        <div className={styles.tableScroll}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Order</th>
                <th>Waktu</th>
                <th>Meja</th>
                <th>Item</th>
                <th>Metode</th>
                <th>Kasir</th>
                <th>Status</th>
                <th className="num">Total</th>
              </tr>
            </thead>
            <tbody>
              {rows.slice(0, limit).map((o) => (
                <tr key={o.id}>
                  <td className="mono">{o.id}</td>
                  <td>{formatDateTime(o.createdAt)}</td>
                  <td>
                    <span className="code-badge">{o.tableCode}</span>
                  </td>
                  <td className={styles.itemsCell}>{o.items.map((i) => `${i.qty}× ${i.name}`).join(", ")}</td>
                  <td>{o.method === "CASH" ? "Tunai" : "QRIS"}</td>
                  <td>{o.handledBy || "-"}</td>
                  <td>
                    <span className={`tag ${STATUS_TAG[o.status]?.[0] || "tag-muted"}`}>{STATUS_TAG[o.status]?.[1] || o.status}</span>
                  </td>
                  <td className="num">{formatRupiah(o.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!rows.length && <div className="empty">Tidak ada transaksi yang cocok.</div>}
        </div>
        {rows.length > limit && (
          <button type="button" className="btn btn-ghost btn-sm" style={{ margin: "12px auto 0" }} onClick={() => setLimit((l) => l + 25)}>
            Tampilkan lebih banyak ({rows.length - limit})
          </button>
        )}
      </section>

      <section className={`${styles.panel} card`}>
        <header>
          <h2>
            <ShieldAlert size={16} aria-hidden="true" /> Audit log pembatalan (void)
          </h2>
          <span className="tag tag-danger">{voids.length} kejadian</span>
        </header>
        <div className={styles.tableScroll}>
          <table className="data-table">
            <thead>
              <tr>
                <th>Waktu</th>
                <th>Order</th>
                <th>Meja</th>
                <th>Diproses oleh</th>
                <th>Alasan</th>
                <th className="num">Nilai</th>
              </tr>
            </thead>
            <tbody>
              {voids.slice(0, 20).map((o) => (
                <tr key={o.id}>
                  <td>{formatDateTime(o.updatedAt)}</td>
                  <td className="mono">{o.id}</td>
                  <td>
                    <span className="code-badge">{o.tableCode}</span>
                  </td>
                  <td>{o.handledBy || "-"}</td>
                  <td>{o.voidReason || "-"}</td>
                  <td className="num">{formatRupiah(o.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!voids.length && <div className="empty">Tidak ada pembatalan. Operasional bersih.</div>}
        </div>
      </section>
      <p className={styles.zonesNote}>
        Zona aktif: {ZONES.map((z) => z.label).join(" • ")}. Omzet bersih = transaksi sukses; omzet kotor = sukses + nilai void.
      </p>
    </div>
  );
}

function Kpi({ label, value, sub, tone = "", hero = false }) {
  return (
    <motion.div className={`${styles.kpi} ${hero ? styles.kpiHero : ""} ${tone ? styles["kpi_" + tone] : ""}`} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ type: "spring", stiffness: 420, damping: 32 }}>
      <span className={styles.kpiLabel}>{label}</span>
      <strong className="mono">{value}</strong>
      <small>{sub}</small>
    </motion.div>
  );
}
