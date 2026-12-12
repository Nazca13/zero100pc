import { ORDER_STATUS, ZONES } from "@/data/mockData";
import { formatDateTime } from "@/lib/format";

const OK = [ORDER_STATUS.PREPARING, ORDER_STATUS.DELIVERING, ORDER_STATUS.COMPLETED];
export const isSuccess = (o) => OK.includes(o.status);

export function startOfDay(d) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

export function dateInputValue(d) {
  const x = new Date(d);
  const m = String(x.getMonth() + 1).padStart(2, "0");
  const day = String(x.getDate()).padStart(2, "0");
  return `${x.getFullYear()}-${m}-${day}`;
}

export function inRange(orders, from, to) {
  const a = startOfDay(from).getTime();
  const b = startOfDay(to).getTime() + 86400000;
  return orders.filter((o) => {
    const t = new Date(o.createdAt).getTime();
    return t >= a && t < b && o.status !== ORDER_STATUS.PENDING;
  });
}

export function summarize(orders) {
  const ok = orders.filter(isSuccess);
  const voided = orders.filter((o) => o.status === ORDER_STATUS.CANCELLED);
  const sum = (list) => list.reduce((s, o) => s + o.total, 0);
  const qris = ok.filter((o) => o.method === "QRIS");
  const cash = ok.filter((o) => o.method === "CASH");
  return {
    net: sum(ok),
    gross: sum(ok) + sum(voided),
    successCount: ok.length,
    qrisTotal: sum(qris),
    qrisCount: qris.length,
    cashTotal: sum(cash),
    cashCount: cash.length,
    voidCount: voided.length,
    voidTotal: sum(voided),
    average: ok.length ? Math.round(sum(ok) / ok.length) : 0,
  };
}

export function perDay(orders, from, to) {
  const days = [];
  for (let t = startOfDay(from).getTime(); t <= startOfDay(to).getTime(); t += 86400000) {
    days.push({ key: dateInputValue(t), t, total: 0, count: 0 });
  }
  const idx = Object.fromEntries(days.map((d) => [d.key, d]));
  for (const o of orders.filter(isSuccess)) {
    const d = idx[dateInputValue(o.createdAt)];
    if (d) {
      d.total += o.total;
      d.count += 1;
    }
  }
  return days;
}

export function perHour(orders) {
  const hours = Array.from({ length: 24 }, (_, h) => ({ h, count: 0 }));
  for (const o of orders.filter(isSuccess)) hours[new Date(o.createdAt).getHours()].count += 1;
  return hours;
}

export function bestSellers(orders, limit = 8) {
  const map = {};
  for (const o of orders.filter(isSuccess)) {
    for (const i of o.items) {
      const cur = (map[i.menuId] ||= { name: i.name, qty: 0, revenue: 0 });
      cur.qty += i.qty;
      cur.revenue += i.qty * i.price;
    }
  }
  return Object.values(map).sort((a, b) => b.qty - a.qty).slice(0, limit);
}

const itemsText = (o) => o.items.map((i) => `${i.qty}x ${i.name}${i.variantLabel ? ` (${i.variantLabel})` : ""}${i.note ? ` [${i.note}]` : ""}`).join("; ");
const STATUS_ID = { PENDING_VERIFICATION: "Menunggu", PREPARING: "Dimasak", DELIVERING: "Diantar", COMPLETED: "Selesai", CANCELLED: "Dibatalkan" };

function txRows(orders) {
  return orders.map((o) => ({
    "No. Order": o.id,
    Waktu: formatDateTime(o.createdAt),
    "Meja/Ruangan": o.tableCode,
    Zona: ZONES.find((z) => z.id === o.zone)?.label || o.zone,
    Metode: o.method === "CASH" ? "Tunai" : "QRIS Dinamis",
    Status: STATUS_ID[o.status] || o.status,
    Kasir: o.handledBy || "-",
    Subtotal: o.subtotal,
    "Kode Unik": o.uniqueCode,
    Total: o.total,
    Item: itemsText(o),
    "Alasan Void": o.voidReason || "",
    "Struk Dicetak": o.prints?.length || 0,
    "Cetak Ulang Oleh": (o.prints || []).slice(1).map((p) => `${p.by} (${formatDateTime(p.at)})`).join("; "),
  }));
}

function triggerDownload(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export async function exportXlsx({ orders, from, to, brandName, shifts = [] }) {
  const XLSX = await import("xlsx");
  const s = summarize(orders);
  const wb = XLSX.utils.book_new();
  const summaryRows = [
    ["Laporan Keuangan", brandName],
    ["Periode", `${dateInputValue(from)} s/d ${dateInputValue(to)}`],
    [],
    ["Omzet kotor", s.gross],
    ["Omzet bersih", s.net],
    ["Transaksi sukses", s.successCount],
    ["QRIS dinamis (Rp)", s.qrisTotal],
    ["QRIS dinamis (transaksi)", s.qrisCount],
    ["Tunai manual (Rp)", s.cashTotal],
    ["Tunai manual (transaksi)", s.cashCount],
    ["Pesanan batal / void", s.voidCount],
    ["Nilai void (Rp)", s.voidTotal],
    ["Rata-rata per transaksi", s.average],
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(summaryRows), "Ringkasan");
  const tx = XLSX.utils.json_to_sheet(txRows(orders));
  tx["!cols"] = [12, 18, 12, 14, 14, 12, 12, 12, 10, 12, 60, 36, 12, 40].map((wch) => ({ wch }));
  XLSX.utils.book_append_sheet(wb, tx, "Transaksi");
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(txRows(orders.filter((o) => o.status === ORDER_STATUS.CANCELLED)).map(({ "No. Order": a, Waktu, "Meja/Ruangan": c, Kasir, Total, "Alasan Void": r }) => ({ "No. Order": a, Waktu, "Meja/Ruangan": c, Kasir, Total, Alasan: r }))),
    "Audit Void"
  );
  const shiftRows = shifts.map((sh) => ({
    Ditutup: formatDateTime(sh.closedAt),
    Kasir: sh.by,
    Dibuka: formatDateTime(sh.openedAt),
    "Order Sukses": sh.orderCount,
    "Tunai (Rp)": sh.cashTotal,
    "QRIS (Rp)": sh.qrisTotal,
    Void: sh.voidCount,
    "Cetak Ulang": sh.reprintCount,
    "Modal Awal": sh.openingCash,
    "Tunai Seharusnya": sh.expectedCash,
    "Tunai Dihitung": sh.countedCash,
    Selisih: sh.diff,
    Catatan: sh.note || "",
  }));
  XLSX.utils.book_append_sheet(wb, shiftRows.length ? XLSX.utils.json_to_sheet(shiftRows) : XLSX.utils.aoa_to_sheet([["Belum ada shift yang ditutup"]]), "Tutup Kasir");
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(bestSellers(orders, 50).map((b) => ({ Menu: b.name, Terjual: b.qty, Pendapatan: b.revenue }))), "Menu Terlaris");
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(perDay(orders, from, to).map((d) => ({ Tanggal: d.key, Transaksi: d.count, Omzet: d.total }))), "Per Hari");
  XLSX.writeFile(wb, `laporan-${dateInputValue(from)}_${dateInputValue(to)}.xlsx`);
}

export async function exportCsv({ orders, from, to }) {
  const XLSX = await import("xlsx");
  const csv = XLSX.utils.sheet_to_csv(XLSX.utils.json_to_sheet(txRows(orders)));
  triggerDownload(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }), `transaksi-${dateInputValue(from)}_${dateInputValue(to)}.csv`);
}

export { triggerDownload };
