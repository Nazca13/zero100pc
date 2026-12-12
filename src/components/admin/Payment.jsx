"use client";

import { QRCodeSVG } from "qrcode.react";
import { CheckCircle2, ScanLine, TriangleAlert, Upload } from "lucide-react";
import { usePosDemo } from "@/context/PosDemoContext";
import { DEMO_STATIC_QRIS, checkStaticQRIS, generateDynamicQRIS } from "@/lib/qrisAdapter";
import { useToast } from "@/components/ui/Toast";
import Dropzone from "@/components/ui/Dropzone";
import styles from "./admin.module.css";

export default function Payment() {
  const { brand, updateBrand } = usePosDemo();
  const toast = useToast();

  const check = checkStaticQRIS(brand.staticQris);
  const preview = check.valid ? generateDynamicQRIS({ staticQrisString: brand.staticQris, amount: 25000, orderId: "PREVIEW" }) : null;

  async function onQrImage(f) {
    if (typeof window.BarcodeDetector === "undefined") {
      toast("Browser ini belum bisa membaca QR dari gambar. Tempel string QRIS secara manual.", "info");
      return;
    }
    try {
      const bmp = await createImageBitmap(f);
      const found = await new window.BarcodeDetector({ formats: ["qr_code"] }).detect(bmp);
      if (!found.length) throw new Error("QR tidak terbaca di gambar ini");
      updateBrand({ staticQris: found[0].rawValue });
      toast("String QRIS berhasil dibaca dari gambar", "success");
    } catch (err) {
      toast(err.message || "Gagal membaca QR", "error");
    }
  }

  return (
    <div className={styles.twoCol}>
      <div className={styles.stack}>
        <section className={`${styles.panel} card`}>
          <header>
            <h2>QRIS statis outlet</h2>
            {check.valid ? (
              <span className="tag tag-success">
                <CheckCircle2 size={13} aria-hidden="true" /> Valid
              </span>
            ) : (
              <span className="tag tag-danger">
                <TriangleAlert size={13} aria-hidden="true" /> Tidak valid
              </span>
            )}
          </header>
          <div className="field">
            <label htmlFor="qs">String QRIS (dimulai 000201…)</label>
            <textarea id="qs" className={`textarea mono ${styles.qrisText}`} value={brand.staticQris} onChange={(e) => updateBrand({ staticQris: e.target.value.trim() })} spellCheck={false} />
          </div>
          <Dropzone compact title="Tarik gambar QRIS statis ke sini" hint="String QRIS dibaca otomatis dari gambar" onFile={onQrImage}>
            <ScanLine size={20} strokeWidth={1.75} aria-hidden="true" />
          </Dropzone>
          {!check.valid && <ul className={styles.errs}>{check.errors.map((e) => <li key={e}>{e}</li>)}</ul>}
          <div className={styles.rowBtns}>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => updateBrand({ staticQris: DEMO_STATIC_QRIS })}>
              <Upload size={16} aria-hidden="true" /> Pakai QRIS demo
            </button>
          </div>
          <p className={styles.hint}>String ini diubah menjadi QRIS dinamis per transaksi oleh engine QRIS dinamis. Dana langsung masuk ke rekening merchant, tanpa potongan gateway.</p>
        </section>
      </div>
      <aside className={styles.previewCol}>
        <div className={`${styles.panel} card ${styles.sticky}`}>
          <header>
            <h2>Contoh QRIS dinamis</h2>
          </header>
          <div className={styles.qrPrev}>
            {preview?.ok ? <QRCodeSVG value={preview.payload} size={160} marginSize={0} /> : <span className={styles.qrBad}>String QRIS belum valid</span>}
            <small>Nominal Rp 25.000 disuntikkan otomatis</small>
          </div>
          <p className={styles.hint}>Setiap checkout membuat QR baru berisi total tagihan dan kode unik, sehingga pelanggan tidak perlu mengetik nominal.</p>
        </div>
      </aside>
    </div>
  );
}
