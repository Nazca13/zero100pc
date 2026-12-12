"use client";

import { useState } from "react";
import { Download, Monitor, Moon, RotateCcw, Sun, Trash2 } from "lucide-react";
import { usePosDemo } from "@/context/PosDemoContext";
import { SEED_BRAND, TENANT_SLUG, THEME_PRESETS } from "@/data/mockData";
import { FONTS, MODE_SEEDS, RADII, contrast, parseHex, resolveMode, themeVars } from "@/lib/brandTheme";
import { fileToDataUrl } from "@/lib/image";
import { triggerDownload } from "@/lib/report";
import { useToast } from "@/components/ui/Toast";
import Dropzone from "@/components/ui/Dropzone";
import BrandMark from "@/components/ui/BrandMark";
import styles from "./admin.module.css";

const SEAT_TERMS = ["Kursi", "Meja", "PC", "Ruangan"];
const THEME_KEYS = ["name", "tagline", "address", "logoUrl", "primary", "mode", "palette", "radius", "font", "labels"];

function Ratio({ a, b, label }) {
  const r = contrast(parseHex(a), parseHex(b));
  const ok = r >= 4.5;
  return (
    <li>
      <span className={styles.ratioSwatch} style={{ background: b, color: a }}>
        Aa
      </span>
      <span>{label}</span>
      <span className={`tag ${ok ? "tag-success" : "tag-warning"}`}>
        {r.toFixed(1)}:1 {ok ? "Lolos" : "Kurang"}
      </span>
    </li>
  );
}

export default function Appearance() {
  const { brand, updateBrand, updateLabels } = usePosDemo();
  const toast = useToast();
  const [previewPage, setPreviewPage] = useState("menu");
  const mode = resolveMode(brand.mode);
  const seeds = { ...MODE_SEEDS[mode], ...(brand.palette?.[mode] || {}) };
  const { vars } = themeVars(brand);

  function setSeed(key, value) {
    updateBrand({ palette: { ...(brand.palette || {}), [mode]: { ...seeds, [key]: value } } });
  }

  async function onLogo(file) {
    try {
      updateBrand({ logoUrl: await fileToDataUrl(file, 320, 0.9) });
      toast("Logo diperbarui di semua halaman", "success");
    } catch (err) {
      toast(err.message, "error");
    }
  }

  function exportTheme() {
    const data = Object.fromEntries(THEME_KEYS.map((k) => [k, brand[k]]));
    triggerDownload(new Blob([JSON.stringify({ kind: "pos-theme", version: 1, ...data }, null, 2)], { type: "application/json" }), `tema-${brand.name.toLowerCase().replace(/\W+/g, "-")}.json`);
    toast("File tema diunduh", "success");
  }

  async function importTheme(file) {
    try {
      const data = JSON.parse(await file.text());
      if (data.kind !== "pos-theme") throw new Error("Bukan file tema POS");
      updateBrand(Object.fromEntries(THEME_KEYS.filter((k) => k in data).map((k) => [k, data[k]])));
      toast("Tema berhasil diterapkan", "success");
    } catch (err) {
      toast(err.message || "File tema tidak valid", "error");
    }
  }

  const previewSrc = previewPage === "menu" ? `/order/${TENANT_SLUG}/VIP-04` : "/";

  return (
    <div className={styles.twoCol}>
      <div className={styles.stack}>
        <section className={`${styles.panel} card`}>
          <header>
            <h2>Identitas</h2>
            <span className={styles.saved}>Tersimpan otomatis</span>
          </header>
          <div className={styles.form}>
            <div className={styles.logoBlock}>
              <BrandMark size={64} showName={false} />
              <div className={styles.logoDrop}>
                <Dropzone compact title="Tarik logo ke sini atau klik" hint="PNG, JPG, atau SVG. Logo persegi atau memanjang (wordmark)." onFile={onLogo} />
                {brand.logoUrl && (
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => updateBrand({ logoUrl: "" })}>
                    <Trash2 size={14} aria-hidden="true" /> Hapus logo
                  </button>
                )}
              </div>
            </div>
            <div className={styles.formGrid}>
              <div className="field">
                <label htmlFor="bn">Nama usaha</label>
                <input id="bn" className="input" value={brand.name} onChange={(e) => updateBrand({ name: e.target.value })} />
              </div>
              <div className="field">
                <label htmlFor="bt">Tagline</label>
                <input id="bt" className="input" value={brand.tagline} onChange={(e) => updateBrand({ tagline: e.target.value })} />
              </div>
            </div>
            <div className="field">
              <label htmlFor="ba">Alamat & kontak (tampil di struk)</label>
              <textarea id="ba" className="textarea" value={brand.address || ""} onChange={(e) => updateBrand({ address: e.target.value })} />
            </div>
          </div>
        </section>

        <section className={`${styles.panel} card`}>
          <header>
            <h2>Teks & label</h2>
          </header>
          <div className={styles.form}>
            <div className="field">
              <span className="label">Sebutan lokasi pelanggan</span>
              <div className={styles.seg}>
                {SEAT_TERMS.map((t) => (
                  <button key={t} type="button" className="chip" aria-pressed={brand.labels.seat === t} onClick={() => updateLabels({ seat: t })}>
                    {t}
                  </button>
                ))}
              </div>
            </div>
            <div className={styles.formGrid}>
              <div className="field">
                <label htmlFor="lh">Judul halaman depan</label>
                <input id="lh" className="input" value={brand.labels.headline} onChange={(e) => updateLabels({ headline: e.target.value })} />
              </div>
              <div className="field">
                <label htmlFor="ls">Anak judul</label>
                <input id="ls" className="input" value={brand.labels.subheadline} onChange={(e) => updateLabels({ subheadline: e.target.value })} />
              </div>
            </div>
            <div className="field">
              <label htmlFor="lf">Penutup struk</label>
              <input id="lf" className="input" value={brand.labels.receiptFooter} onChange={(e) => updateLabels({ receiptFooter: e.target.value })} />
            </div>
          </div>
        </section>

        <section className={`${styles.panel} card`}>
          <header>
            <h2>Tema siap pakai</h2>
          </header>
          <div className={styles.presets}>
            {THEME_PRESETS.map((p) => {
              const pm = p.mode;
              const ps = { ...MODE_SEEDS[pm], ...(p.palette?.[pm] || {}) };
              const active = brand.primary.toLowerCase() === p.primary.toLowerCase() && brand.mode === p.mode && brand.font === p.font && brand.radius === p.radius;
              return (
                <button
                  key={p.id}
                  type="button"
                  className={styles.preset}
                  aria-pressed={active}
                  onClick={() => updateBrand({ primary: p.primary, mode: p.mode, palette: p.palette, radius: p.radius, font: p.font })}
                >
                  <span className={styles.presetArt} style={{ background: ps.canvas, borderRadius: RADII[p.radius].md }}>
                    <span style={{ background: ps.surface }} />
                    <span style={{ background: p.primary }} />
                    <i style={{ color: ps.text, fontFamily: FONTS[p.font].css }}>Aa</i>
                  </span>
                  <span>{p.name}</span>
                </button>
              );
            })}
          </div>
        </section>

        <section className={`${styles.panel} card`}>
          <header>
            <h2>Warna & gaya</h2>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => updateBrand({ palette: null })}>
              <RotateCcw size={14} aria-hidden="true" /> Netral bawaan
            </button>
          </header>
          <div className={styles.form}>
            <div className="field">
              <span className="label">Mode tampilan</span>
              <div className={styles.seg}>
                {[
                  ["light", "Terang", Sun],
                  ["dark", "Gelap", Moon],
                  ["auto", "Ikuti perangkat", Monitor],
                ].map(([id, label, Icon]) => (
                  <button key={id} type="button" className="chip" aria-pressed={brand.mode === id} onClick={() => updateBrand({ mode: id })}>
                    <Icon size={14} aria-hidden="true" /> {label}
                  </button>
                ))}
              </div>
            </div>

            <div className={styles.colors}>
              {[
                ["primary", "Warna utama", brand.primary, (v) => updateBrand({ primary: v })],
                ["canvas", "Latar", seeds.canvas, (v) => setSeed("canvas", v)],
                ["surface", "Permukaan", seeds.surface, (v) => setSeed("surface", v)],
                ["text", "Teks", seeds.text, (v) => setSeed("text", v)],
              ].map(([key, label, value, set]) => (
                <label key={key} className={styles.colorField}>
                  <input type="color" value={value} onChange={(e) => set(e.target.value)} aria-label={label} />
                  <span>
                    <strong>{label}</strong>
                    <input
                      className={`mono ${styles.hexInput}`}
                      defaultValue={value.toUpperCase()}
                      key={value}
                      aria-label={`${label} (hex)`}
                      onBlur={(e) => parseHex(e.target.value) && set("#" + e.target.value.replace("#", ""))}
                    />
                  </span>
                </label>
              ))}
            </div>
            <p className={styles.hint}>Warna latar, permukaan, dan teks disimpan terpisah untuk mode {mode === "dark" ? "gelap" : "terang"}.</p>

            <ul className={styles.ratios} aria-label="Pemeriksaan kontras">
              <Ratio a={vars["--brand-on-primary"]} b={vars["--brand-primary"]} label="Teks di tombol utama" />
              <Ratio a={vars["--brand-ink"]} b={vars["--bg-canvas"]} label="Warna brand sebagai teks" />
              <Ratio a={vars["--text-secondary"]} b={vars["--bg-surface"]} label="Teks sekunder" />
            </ul>

            <div className={styles.formGrid}>
              <div className="field">
                <span className="label">Sudut</span>
                <div className={styles.seg}>
                  {Object.entries(RADII).map(([id, r]) => (
                    <button key={id} type="button" className="chip" aria-pressed={brand.radius === id} onClick={() => updateBrand({ radius: id })}>
                      <span className={styles.radiusIcon} style={{ borderTopLeftRadius: r.lg }} aria-hidden="true" /> {r.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="field">
                <span className="label">Huruf</span>
                <div className={styles.seg}>
                  {Object.entries(FONTS).map(([id, f]) => (
                    <button key={id} type="button" className="chip" style={{ fontFamily: f.css }} aria-pressed={brand.font === id} onClick={() => updateBrand({ font: id })}>
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className={`${styles.panel} card`}>
          <header>
            <h2>Simpan & pakai ulang tema</h2>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => updateBrand(Object.fromEntries(THEME_KEYS.map((k) => [k, SEED_BRAND[k]])))}>
              <RotateCcw size={14} aria-hidden="true" /> Kembalikan bawaan
            </button>
          </header>
          <div className={styles.exportRow}>
            <button type="button" className="btn btn-primary btn-sm" onClick={exportTheme}>
              <Download size={14} aria-hidden="true" /> Unduh tema (.json)
            </button>
            <Dropzone compact accept="application/json,.json" title="Tarik file tema ke sini" hint="Terapkan tema dari cabang atau outlet lain" onFile={importTheme} />
          </div>
        </section>
      </div>

      <aside className={styles.previewCol}>
        <div className={styles.sticky}>
          <div className={styles.previewHead}>
            <h2>Pratinjau langsung</h2>
            <div className={styles.seg}>
              <button type="button" className="chip" aria-pressed={previewPage === "menu"} onClick={() => setPreviewPage("menu")}>
                Menu pelanggan
              </button>
              <button type="button" className="chip" aria-pressed={previewPage === "home"} onClick={() => setPreviewPage("home")}>
                Beranda
              </button>
            </div>
          </div>
          <div className={styles.device}>
            <iframe key={previewSrc} src={previewSrc} title="Pratinjau halaman pelanggan" />
          </div>
          <p className={styles.hint}>Pratinjau ini adalah halaman asli. Setiap perubahan langsung terlihat di HP pelanggan dan layar kasir.</p>
        </div>
      </aside>
    </div>
  );
}
