"use client";

import { useState } from "react";
import { Bell, Clock3, Database, Download, ReceiptText, RotateCcw, ShoppingBag, UserRound, Wallet } from "lucide-react";
import { usePosDemo } from "@/context/PosDemoContext";
import { computeTotals, isStoreOpen } from "@/lib/pricing";
import { formatRupiah } from "@/lib/format";
import { triggerDownload } from "@/lib/report";
import { updateSessionUser } from "@/lib/demoSupabase";
import { isApiMode } from "@/lib/api";
import { useToast } from "@/components/ui/Toast";
import Dropzone from "@/components/ui/Dropzone";
import Modal from "@/components/ui/Modal";
import styles from "./admin.module.css";

function Toggle({ label, hint, checked, onChange }) {
  return (
    <div className={styles.setRow}>
      <span>
        <strong>{label}</strong>
        {hint && <small>{hint}</small>}
      </span>
      <button type="button" role="switch" aria-checked={!!checked} aria-label={label} className="switch" onClick={() => onChange(!checked)} />
    </div>
  );
}

function Field({ label, hint, children }) {
  return (
    <div className={styles.setRow}>
      <span>
        <strong>{label}</strong>
        {hint && <small>{hint}</small>}
      </span>
      <span className={styles.setControl}>{children}</span>
    </div>
  );
}

function Section({ icon: Icon, title, children }) {
  return (
    <section className={`${styles.panel} card`}>
      <header>
        <h2>
          <Icon size={16} aria-hidden="true" /> {title}
        </h2>
      </header>
      <div className={styles.setList}>{children}</div>
    </section>
  );
}

const num = (v, min = 0, max = 1e9) => Math.min(max, Math.max(min, Number(String(v).replace(/[^\d.]/g, "")) || 0));

export default function Settings({ currentUser }) {
  const { settings, updateSettings, users, upsertUser, resetDemo, restoreBackup, ...state } = usePosDemo();
  const toast = useToast();
  const me = users.find((u) => u.id === currentUser.id) || currentUser;
  const [profile, setProfile] = useState({ name: me.name, email: me.email, password: "" });
  const [confirmReset, setConfirmReset] = useState(false);
  const set = (patch) => updateSettings(patch);
  const sample = computeTotals(50000, settings, settings.uniqueCode ? 37 : 0);
  const openNow = isStoreOpen(settings);

  function saveProfile() {
    const email = profile.email.trim().toLowerCase();
    if (!profile.name.trim() || !/^\S+@\S+\.\S+$/.test(email)) return toast("Nama dan email wajib valid", "error");
    if (users.some((u) => u.email.toLowerCase() === email && u.id !== me.id)) return toast("Email sudah dipakai akun lain", "error");
    if (profile.password && profile.password.length < 6) return toast("Kata sandi minimal 6 karakter", "error");
    upsertUser({ id: me.id, name: profile.name.trim(), email, ...(profile.password ? { password: profile.password } : {}) });
    updateSessionUser({ name: profile.name.trim(), email });
    setProfile((p) => ({ ...p, password: "" }));
    toast("Profil disimpan", "success");
  }

  function exportBackup() {
    const { brand, tables, categories, menu, orders, orderSeq } = state;
    const data = { kind: "pos-backup", version: 1, exportedAt: new Date().toISOString(), brand, tables, categories, menu, users, settings, orders, orderSeq };
    triggerDownload(new Blob([JSON.stringify(data)], { type: "application/json" }), `backup-${brand.name.toLowerCase().replace(/\W+/g, "-")}.json`);
    toast("Backup diunduh", "success");
  }

  async function importBackup(file) {
    try {
      const data = JSON.parse(await file.text());
      if (data.kind !== "pos-backup" || !Array.isArray(data.menu) || !data.brand) throw new Error("Bukan file backup POS");
      if (!data.users?.some((u) => u.id === currentUser.id && u.role === "owner")) throw new Error("Backup ini tidak berisi akun Owner kamu");
      const { kind, version, exportedAt, ...rest } = data;
      void kind, version, exportedAt;
      restoreBackup(rest);
      toast("Data dipulihkan dari backup", "success");
    } catch (err) {
      toast(err.message || "File backup tidak valid", "error");
    }
  }

  return (
    <div className={styles.settingsGrid}>
      <Section icon={Clock3} title="Status toko & jam operasional">
        <div className={styles.storeState} data-open={openNow || undefined}>
          <span className={styles.storeDot} aria-hidden="true" />
          <strong>{openNow ? "Sedang menerima pesanan" : "Tidak menerima pesanan"}</strong>
        </div>
        <Toggle label="Terima pesanan online" hint="Matikan saat dapur penuh atau tutup. Pelanggan langsung melihat pesan di bawah." checked={settings.storeOpen} onChange={(v) => set({ storeOpen: v })} />
        <div className="field">
          <label htmlFor="cm">Pesan saat tutup</label>
          <textarea id="cm" className="textarea" value={settings.closedMessage} onChange={(e) => set({ closedMessage: e.target.value })} />
        </div>
        <Toggle label="Ikuti jadwal otomatis" hint="Di luar jam ini menu otomatis terkunci. Jam tutup boleh lewat tengah malam." checked={settings.useSchedule} onChange={(v) => set({ useSchedule: v })} />
        <Field label="Jam buka – tutup">
          <input type="time" className="input" aria-label="Jam buka" value={settings.openTime} onChange={(e) => set({ openTime: e.target.value })} disabled={!settings.useSchedule} />
          <input type="time" className="input" aria-label="Jam tutup" value={settings.closeTime} onChange={(e) => set({ closeTime: e.target.value })} disabled={!settings.useSchedule} />
        </Field>
        <Field label="Estimasi waktu saji" hint="Ditampilkan ke pelanggan di halaman menu.">
          <input className="input mono" inputMode="numeric" value={settings.prepMinutes} onChange={(e) => set({ prepMinutes: num(e.target.value, 0, 180) })} aria-label="Menit" />
          <span className={styles.unit}>menit</span>
        </Field>
      </Section>

      <Section icon={ShoppingBag} title="Aturan pesanan">
        <Field label="Minimum pesanan" hint="0 berarti tanpa minimum.">
          <input className="input mono" inputMode="numeric" value={settings.minOrder} onChange={(e) => set({ minOrder: num(e.target.value) })} aria-label="Minimum pesanan (Rp)" />
          <span className={styles.unit}>Rp</span>
        </Field>
        <Field label="Maksimal jumlah per menu" hint="Mencegah salah ketik jumlah besar.">
          <input className="input mono" inputMode="numeric" value={settings.maxQtyPerItem} onChange={(e) => set({ maxQtyPerItem: num(e.target.value, 1, 99) })} aria-label="Maksimal jumlah" />
          <span className={styles.unit}>porsi</span>
        </Field>
        <Toggle label="Izinkan catatan dapur" hint="Pelanggan bisa menulis catatan seperti tanpa bawang." checked={settings.allowNotes} onChange={(v) => set({ allowNotes: v })} />
      </Section>

      <Section icon={Wallet} title="Pembayaran & biaya">
        <Field label="Batas waktu bayar QRIS">
          <input className="input mono" inputMode="numeric" value={settings.paymentWindowMin} onChange={(e) => set({ paymentWindowMin: num(e.target.value, 1, 60) })} aria-label="Menit" />
          <span className={styles.unit}>menit</span>
        </Field>
        <Toggle label="Kode unik di nominal" hint="Menambah Rp 1–99 agar kasir mudah mencocokkan mutasi." checked={settings.uniqueCode} onChange={(v) => set({ uniqueCode: v })} />
        <Field label="Kode unik maksimal">
          <input className="input mono" inputMode="numeric" value={settings.uniqueMax} onChange={(e) => set({ uniqueMax: num(e.target.value, 1, 999) })} disabled={!settings.uniqueCode} aria-label="Kode unik maksimal" />
          <span className={styles.unit}>Rp</span>
        </Field>
        <Toggle label="Wajib unggah bukti transfer" hint="Tombol Saya Sudah Bayar terkunci sampai bukti diunggah." checked={settings.requireProof} onChange={(v) => set({ requireProof: v })} />
        <Field label="Biaya layanan">
          <select className="select" value={settings.serviceType} onChange={(e) => set({ serviceType: e.target.value })} aria-label="Jenis biaya layanan">
            <option value="none">Tidak ada</option>
            <option value="percent">Persen</option>
            <option value="fixed">Nominal tetap</option>
          </select>
          <input className="input mono" inputMode="numeric" value={settings.serviceValue} onChange={(e) => set({ serviceValue: num(e.target.value) })} disabled={settings.serviceType === "none"} aria-label="Nilai biaya layanan" />
          <span className={styles.unit}>{settings.serviceType === "percent" ? "%" : "Rp"}</span>
        </Field>
        <Field label="Pajak (PB1)" hint="Dihitung dari subtotal + biaya layanan.">
          <input className="input mono" inputMode="decimal" value={settings.taxPercent} onChange={(e) => set({ taxPercent: num(e.target.value, 0, 30) })} aria-label="Pajak persen" />
          <span className={styles.unit}>%</span>
        </Field>
        <div className={styles.calc}>
          <span>Contoh pesanan Rp 50.000</span>
          <span>
            Layanan {formatRupiah(sample.service)} • Pajak {formatRupiah(sample.tax)} • Kode unik {formatRupiah(sample.uniqueCode)}
          </span>
          <strong className="mono">Total {formatRupiah(sample.total)}</strong>
        </div>
      </Section>

      <Section icon={Bell} title="Kasir & notifikasi">
        <Toggle label="Ulangi alarm" hint="Bunyi setiap 15 detik selama masih ada pesanan yang belum diverifikasi." checked={settings.soundRepeat} onChange={(v) => set({ soundRepeat: v })} />
        <Toggle label="Cetak struk otomatis" hint="Bawaan saat kasir membuka dasbor. Bisa diubah per shift." checked={settings.autoPrint} onChange={(v) => set({ autoPrint: v })} />
        <Field label="Ukuran kertas bawaan">
          <div className={styles.seg}>
            {[58, 80].map((w) => (
              <button key={w} type="button" className="chip" aria-pressed={Number(settings.defaultPaper) === w} onClick={() => set({ defaultPaper: w })}>
                {w}mm
              </button>
            ))}
          </div>
        </Field>
      </Section>

      <Section icon={ReceiptText} title="Struk & nomor pesanan">
        <Toggle label="Tampilkan logo di struk" checked={settings.receiptShowLogo} onChange={(v) => set({ receiptShowLogo: v })} />
        <Toggle label="Tampilkan alamat & kontak" checked={settings.receiptShowAddress} onChange={(v) => set({ receiptShowAddress: v })} />
        <Field label="Awalan nomor pesanan" hint="Berlaku untuk pesanan berikutnya.">
          <input className="input mono" value={settings.orderPrefix} maxLength={6} onChange={(e) => set({ orderPrefix: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "") })} aria-label="Awalan nomor pesanan" />
          <span className={`mono ${styles.unit}`}>{settings.orderPrefix || "Z100"}-0001</span>
        </Field>
      </Section>

      <Section icon={UserRound} title="Profil saya">
        <div className={styles.formGrid}>
          <div className="field">
            <label htmlFor="pn">Nama</label>
            <input id="pn" className="input" value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} />
          </div>
          <div className="field">
            <label htmlFor="pe">Email login</label>
            <input id="pe" className="input" type="email" value={profile.email} onChange={(e) => setProfile({ ...profile, email: e.target.value })} />
          </div>
        </div>
        <div className="field">
          <label htmlFor="pp">Kata sandi baru</label>
          <input id="pp" className="input" type="password" autoComplete="new-password" placeholder="Kosongkan jika tidak diganti" value={profile.password} onChange={(e) => setProfile({ ...profile, password: e.target.value })} />
        </div>
        <button type="button" className="btn btn-primary btn-sm" style={{ alignSelf: "flex-start" }} onClick={saveProfile}>
          Simpan profil
        </button>
      </Section>

      <Section icon={Database} title="Data & cadangan">
        <p className={styles.hint} style={{ marginTop: 0 }}>
          Backup berisi brand, menu, meja, akun, pengaturan, dan seluruh riwayat transaksi.
        </p>
        <div className={styles.exportRow}>
          <button type="button" className="btn btn-primary btn-sm" onClick={exportBackup}>
            <Download size={14} aria-hidden="true" /> Unduh backup (.json)
          </button>
          <Dropzone compact accept="application/json,.json" title="Pulihkan dari file backup" hint="Tarik file backup ke sini" onFile={importBackup} />
        </div>
        {!isApiMode && (
          <button type="button" className="btn btn-danger btn-sm" style={{ alignSelf: "flex-start" }} onClick={() => setConfirmReset(true)}>
            <RotateCcw size={14} aria-hidden="true" /> Reset ke data demo
          </button>
        )}
      </Section>

      <Modal
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        title="Reset semua data?"
        width={440}
        footer={
          <>
            <button type="button" className="btn btn-ghost" onClick={() => setConfirmReset(false)}>
              Batal
            </button>
            <button
              type="button"
              className="btn btn-danger"
              style={{ flex: 1 }}
              onClick={() => {
                resetDemo();
                setConfirmReset(false);
                toast("Data dikembalikan ke kondisi demo", "info");
              }}
            >
              Ya, reset
            </button>
          </>
        }
      >
        <p style={{ color: "var(--text-secondary)" }}>Menu, meja, akun, pengaturan, dan riwayat transaksi kembali ke data contoh. Unduh backup dulu jika perlu.</p>
      </Modal>
    </div>
  );
}
