"use client";

import { usePosDemo } from "@/context/PosDemoContext";
import { ZONES } from "@/data/mockData";
import { formatDateTime, formatRupiah } from "@/lib/format";

// Monochrome paper preview; globals.css prints only `.thermal-receipt` via window.print().
// printNo > 1 marks the paper as a copy so a reprint can't pass as a second original.
export default function ThermalReceipt({ order, width = 58, printNo = 1 }) {
  const { brand, settings } = usePosDemo();
  const zone = ZONES.find((z) => z.id === order.zone);
  const rule = <div style={{ borderTop: "1px dashed #000", margin: "5px 0" }} />;
  return (
    <div className="thermal-receipt" data-width={width}>
      <div style={{ textAlign: "center" }}>
        {settings.receiptShowLogo && brand.logoUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={brand.logoUrl} alt="" style={{ display: "block", maxHeight: 36, maxWidth: "80%", margin: "0 auto 4px", filter: "grayscale(1) contrast(1.4)" }} />
        )}
        <div style={{ fontWeight: 700, fontSize: "1.15em", letterSpacing: "0.02em" }}>{brand.name}</div>
        {(settings.receiptShowAddress ? brand.address || "" : "").split("\n").filter(Boolean).map((l, i) => (
          <div key={i}>{l}</div>
        ))}
      </div>
      {printNo > 1 && (
        <div style={{ textAlign: "center", fontWeight: 700, border: "1px solid #000", margin: "6px 0 2px", padding: "2px 0" }}>
          SALINAN KE-{printNo - 1}
        </div>
      )}
      {rule}
      <div>No    : {order.id}</div>
      <div>Waktu : {formatDateTime(order.createdAt)}</div>
      <div>Kasir : {order.handledBy || "-"}</div>
      <div>Bayar : {order.method === "CASH" ? "TUNAI" : "QRIS DINAMIS"}</div>
      {rule}
      <div style={{ textAlign: "center", padding: "6px 0" }}>
        <div style={{ fontSize: "0.85em" }}>ANTAR KE</div>
        <div style={{ fontSize: "2.4em", fontWeight: 700, lineHeight: 1.1, border: "2px solid #000", margin: "4px 0", padding: "2px 0" }}>{order.tableCode}</div>
        <div style={{ fontSize: "0.85em" }}>{zone?.label}</div>
      </div>
      {rule}
      {order.items.map((it, i) => (
        <div key={i} style={{ marginBottom: 4 }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 6 }}>
            <span>
              {it.qty}x {it.name}
            </span>
            <span>{formatRupiah(it.price * it.qty).replace("Rp ", "")}</span>
          </div>
          {it.variantLabel && <div style={{ paddingLeft: 12 }}>+ {it.variantLabel}</div>}
          {it.note && <div style={{ paddingLeft: 12, fontWeight: 700 }}>** {it.note}</div>}
        </div>
      ))}
      {rule}
      <div style={{ display: "flex", justifyContent: "space-between" }}>
        <span>Subtotal</span>
        <span>{formatRupiah(order.subtotal)}</span>
      </div>
      {order.serviceFee > 0 && (
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <span>Layanan</span>
          <span>{formatRupiah(order.serviceFee)}</span>
        </div>
      )}
      {order.tax > 0 && (
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <span>Pajak</span>
          <span>{formatRupiah(order.tax)}</span>
        </div>
      )}
      {order.uniqueCode > 0 && (
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <span>Kode unik</span>
          <span>{formatRupiah(order.uniqueCode)}</span>
        </div>
      )}
      <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 700, fontSize: "1.1em", marginTop: 2 }}>
        <span>TOTAL</span>
        <span>{formatRupiah(order.total)}</span>
      </div>
      {rule}
      <div style={{ textAlign: "center", marginTop: 4 }}>
        <div>{brand.labels?.receiptFooter || "Terima kasih!"}</div>
      </div>
    </div>
  );
}
