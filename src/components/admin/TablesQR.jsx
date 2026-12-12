"use client";

import { useMemo, useState } from "react";
import { QRCodeCanvas } from "qrcode.react";
import { Download, Plus, Printer, Trash2 } from "lucide-react";
import { usePosDemo } from "@/context/PosDemoContext";
import { TENANT_SLUG, ZONES } from "@/data/mockData";
import { useToast } from "@/components/ui/Toast";
import styles from "./admin.module.css";

function stickerPng(canvas, { brandName, code, zone, primary }) {
  const W = 640;
  const H = 820;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d");
  g.fillStyle = "#ffffff";
  g.fillRect(0, 0, W, H);
  g.fillStyle = "#09090b";
  g.fillRect(0, 0, W, 120);
  g.fillStyle = primary;
  g.fillRect(0, 120, W, 8);
  g.fillStyle = "#fafafa";
  g.font = "800 40px system-ui, sans-serif";
  g.textAlign = "center";
  g.fillText(brandName.toUpperCase(), W / 2, 76);
  g.drawImage(canvas, 100, 170, 440, 440);
  g.fillStyle = "#09090b";
  g.font = "700 84px ui-monospace, Menlo, monospace";
  g.fillText(code, W / 2, 700);
  g.fillStyle = "#52525b";
  g.font = "600 26px system-ui, sans-serif";
  g.fillText(`${zone} • Scan untuk pesan`, W / 2, 750);
  g.font = "500 20px system-ui, sans-serif";
  g.fillText("Dibayar via QRIS • diantar ke tempatmu", W / 2, 788);
  return c.toDataURL("image/png");
}

export default function TablesQR() {
  const { tables, brand, addTable, removeTable, updateBrand } = usePosDemo();
  const toast = useToast();
  const [zone, setZone] = useState("reguler");
  const [code, setCode] = useState("");
  const origin = brand.baseUrl || (typeof window !== "undefined" ? window.location.origin : "");

  const suggestion = useMemo(() => {
    const z = ZONES.find((x) => x.id === zone);
    if (zone === "team") return `${z.prefix}-${String.fromCharCode(65 + tables.filter((t) => t.zone === "team").length)}`;
    const n = tables.filter((t) => t.zone === zone).length + 1;
    return `${z.prefix}-${String(n).padStart(2, "0")}`;
  }, [zone, tables]);

  function add(e) {
    e.preventDefault();
    const value = code.trim() || suggestion;
    if (!addTable(value, zone)) {
      toast(`Kode ${value.toUpperCase()} sudah dipakai`, "error");
      return;
    }
    toast(`${value.toUpperCase()} ditambahkan`, "success");
    setCode("");
  }

  function download(t) {
    const canvas = document.getElementById(`qr-${t.code}`);
    const zoneLabel = ZONES.find((z) => z.id === t.zone)?.label || "";
    const url = stickerPng(canvas, { brandName: brand.name, code: t.code, zone: zoneLabel, primary: brand.primary });
    const a = document.createElement("a");
    a.href = url;
    a.download = `stiker-${t.code}.png`;
    a.click();
  }

  async function downloadAll() {
    for (const t of tables) {
      download(t);
      await new Promise((r) => setTimeout(r, 180));
    }
    toast(`${tables.length} stiker diunduh`, "success");
  }

  const urlFor = (c) => `${origin}/order/${TENANT_SLUG}/${encodeURIComponent(c)}`;

  return (
    <div className={styles.stack}>
      <section className={`${styles.panel} card no-print`}>
        <header>
          <h2>Tambah meja / ruangan</h2>
          <span className="tag tag-muted">{tables.length} lokasi</span>
        </header>
        <form className={styles.addRow} onSubmit={add}>
          <div className="field">
            <label htmlFor="zone">Zona</label>
            <select id="zone" className="select" value={zone} onChange={(e) => setZone(e.target.value)}>
              {ZONES.map((z) => (
                <option key={z.id} value={z.id}>
                  {z.label}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="code">Kode (kosongkan untuk otomatis)</label>
            <input id="code" className="input mono" placeholder={suggestion} value={code} onChange={(e) => setCode(e.target.value)} />
          </div>
          <button type="submit" className="btn btn-primary">
            <Plus size={16} strokeWidth={2.5} aria-hidden="true" /> Tambah
          </button>
        </form>
        <div className="field" style={{ marginTop: 14 }}>
          <label htmlFor="base">Alamat dasar QR (agar bisa di-scan dari HP)</label>
          <input id="base" className="input mono" value={brand.baseUrl || ""} placeholder={origin || "http://192.168.0.27:3000"} onChange={(e) => updateBrand({ baseUrl: e.target.value.replace(/\/$/, "") })} />
          <small className={styles.hint}>Jika kosong, memakai alamat browser ini ({origin || "…"}). Untuk uji di HP, isi dengan IP jaringan lokal, contoh http://192.168.0.27:3000.</small>
        </div>
        <div className={styles.rowBtns} style={{ marginTop: 14 }}>
          <button type="button" className="btn btn-ghost btn-sm" onClick={downloadAll} disabled={!tables.length}>
            <Download size={16} aria-hidden="true" /> Unduh semua (PNG)
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => window.print()} disabled={!tables.length}>
            <Printer size={16} aria-hidden="true" /> Cetak lembar stiker
          </button>
        </div>
      </section>

      <div className="print-area">
        {ZONES.map((z) => {
          const list = tables.filter((t) => t.zone === z.id);
          if (!list.length) return null;
          return (
            <section key={z.id} className={styles.zoneBlock}>
              <h3>
                {z.label} <span className="tag tag-muted no-print">{list.length}</span>
              </h3>
              <div className={styles.qrGrid}>
                {list.map((t) => (
                  <article key={t.code} className={styles.sticker}>
                    <strong className={styles.stickerBrand}>{brand.name}</strong>
                    <div className={styles.qrBox}>
                      <QRCodeCanvas id={`qr-${t.code}`} value={urlFor(t.code)} size={168} marginSize={0} level="M" />
                    </div>
                    <strong className={`mono ${styles.stickerCode}`}>{t.code}</strong>
                    <span className={styles.stickerZone}>{z.label} • Scan untuk pesan</span>
                    <div className={`${styles.stickerActions} no-print`}>
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => download(t)} aria-label={`Unduh stiker ${t.code}`}>
                        <Download size={14} aria-hidden="true" /> PNG
                      </button>
                      <button type="button" className="btn btn-danger btn-sm" onClick={() => removeTable(t.code)} aria-label={`Hapus ${t.code}`}>
                        <Trash2 size={14} aria-hidden="true" />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
