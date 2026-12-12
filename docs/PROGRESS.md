# PROGRESS — Log Pengerjaan

Format: setiap step mencatat **yang dibangun**, **cara verifikasi**, dan **status**. Tambahkan entri baru di paling bawah.

| Step | Lingkup | Status |
|---|---|---|
| 0 | Design system, struktur folder, seed data, adapter QRIS, store + sync antar-tab | ✅ Selesai |
| 1 | Login & role gate (adapter Supabase demo) | ✅ Selesai |
| 2 | Storefront pelanggan | ✅ Selesai |
| 3 | Checkout QRIS dinamis + tracker | ✅ Selesai |
| 4 | Kasir & Kitchen Display | ✅ Selesai |
| 5 | Owner: laporan, white-label, meja & QR, menu, akun | ✅ Selesai |
| 6 | Redesign mengikuti `inspiration-asset/` + foto menu | ✅ Selesai |
| 7 | White-label penuh (mesin tema, preset, label, drag & drop) | ✅ Selesai |
| 8 | Pengaturan lengkap + profil + backup | ✅ Selesai |
| 9 | Kelancaran (debounce sync, animasi) + sinkron lintas perangkat | ✅ Selesai |
| 10 | Backend nyata (Supabase/REST) | ⏳ Belum — lihat `BACKEND_GUIDELINE.md` |

---

## Step 0 — Fondasi
- Token CSS, reset, gaya cetak thermal (`src/app/globals.css`).
- Seed data PC cafe (`src/data/mockData.js`): 16 menu, 5 kategori, 23 meja di 4 zona, 3 akun, riwayat 14 hari (deterministik).
- `src/lib/qrisAdapter.js` → engine `src/lib/qris/` (hasil build paket `qris-dynamic`).
- `src/context/PosDemoContext.js`: state + localStorage + BroadcastChannel.
- **Verifikasi**: buka 2 tab, buat order di satu tab → tab lain ikut berubah.

## Step 1 — Login
- `src/lib/auth.js` memakai `@supabase/supabase-js` bila `NEXT_PUBLIC_SUPABASE_URL/ANON_KEY` ada, selain itu adapter `src/lib/demoSupabase.js` dengan API yang sama.
- Redirect per peran: owner → `/admin`, kasir → `/kasir`; `RoleGate` melindungi halaman.
- **Verifikasi**: buka `/kasir` tanpa login → dialihkan ke `/login`; tombol "Masuk cepat" Owner/Kasir.

## Step 2–3 — Pelanggan
- Storefront, sheet varian, keranjang (`src/lib/cartStore.js` per meja), checkout QRIS + timer + bukti, tracker live.
- **Verifikasi**: `/order/zero100-moi/VIP-04` → pesan → bayar → tracker "Menunggu Verifikasi".

## Step 4 — Kasir
- Papan 3 kolom, alarm, verifikasi, tolak, struk 58/80, order tunai, stok cepat.
- **Verifikasi**: buka `/kasir` di tab lain, ulangi Step 3 → alarm + banner, terima → tracker pelanggan "Dimasak".

## Step 5 — Owner
- Laporan + ekspor xlsx/csv, branding, QR stiker, CRUD menu, akun.

## Step 6–7 — Redesign & white-label
- Tema terang default, foto lokal `public/menu/*.jpg` (sumber TheMealDB/TheCocktailDB, **khusus demo**).
- `brandTheme.js`: token dari seed, cek kontras, preset, radius, font, boot script anti-flash.
- Tampilan & Brand + Pembayaran QRIS dipisah; dropzone; ekspor/impor tema; urutkan kategori dengan drag.

## Step 8 — Pengaturan
- `settings` di state (`SEED_SETTINGS`), logika harga di `src/lib/pricing.js` (layanan, pajak, kode unik, jam buka).
- Dipakai di keranjang, checkout, order, struk, kasir (alarm berulang, kertas default, auto-print).
- Profil Owner, backup/restore JSON, reset demo.

## Step 9 — Kelancaran & lintas perangkat
- Simpan + broadcast digabung tiap 120 ms (aksi dengan event tetap seketika) → mengetik & color picker mulus.
- Foto fade-in, grid kategori re-layout halus, transisi halaman, tab admin tanpa jeda.
- Relay demo `src/app/api/sync/route.js` (memori server) + polling 1,5 dtk → HP pelanggan & laptop kasir tersinkron lewat LAN. Event di-deduplikasi dengan `uid`.
- **Verifikasi**: buka menu di HP (`http://<IP-LAN>:3000/order/zero100-moi/REG-05`), kasir di laptop → status pesanan di HP berubah saat kasir menerima.

## Step 10 — Rapikan tata letak + siap dicolok backend
- Storefront: kategori jadi baris pill (ikon + nama + jumlah), tepi kanan memudar saat bisa digeser; nama menu dipatok 2 baris agar kartu sejajar; judul & jarak antarbagian diseragamkan.
- Kasir: topbar dikelompokkan (alat suara/cetak • stok • order tunai • akun); di HP berubah jadi ikon; status sinkron jadi pill "Tersinkron"; kolom papan mengisi tinggi layar; angka omzet tidak patah baris.
- Admin: tidak ada lagi scroll horizontal di HP (grid `minmax(0,1fr)`); Pengaturan memakai tata letak masonry tanpa celah kosong.
- **Mode API**: `src/lib/api.js` (klien REST sesuai `openapi.yaml`) + `PosDemoContext` otomatis pindah ke server bila `NEXT_PUBLIC_API_URL` diisi. Login REST, sesi checkout dari server, upload gambar, update optimistik + rollback, polling 3 dtk → event yang sama. Detail: `BACKEND_GUIDELINE.md` §1, §5, §11.
- OpenAPI: tambah `GET /public/tenants/{slug}/tables`; kategori memakai nama (`PUT /categories/order {names}`, `DELETE /categories/{name}`).
- **Verifikasi**: `npm run check:api`; mode API diuji end-to-end terhadap mock server (login, menu, checkout, order, alarm kasir, status ke pelanggan, stok) 9/9 lulus.

## Hasil uji otomatis terakhir
Playwright (Chrome): 15/15 alur utama + 4/4 lintas perangkat (mode demo) + 9/9 mode API (mock backend), tanpa error konsol. Tidak ada scroll horizontal di 390 px pada semua halaman. Lint bersih, `next build` sukses.

## Persiapan serah ke client (2026-12-12)
- `xlsx` diganti ke rilis resmi SheetJS 0.20.3 (versi npm 0.18.5 punya celah keamanan tinggi) → `npm audit` 0 celah.
- Folder alat development (`.agents/`, `.claude/`, `.playwright/`, `inspiration-asset/`, `skills-lock.json`) di-ignore.
- **Verifikasi**: lint bersih, `next build` sukses, smoke test build produksi (semua halaman 390 px tanpa scroll horizontal, login Owner, ekspor Excel) tanpa error konsol.

## Logo ZERO100 untuk presentasi (2026-12-12)
- Sumber `public/logo/a33b7921….png` dipotong → `public/logo/zero100-wordmark.png` (logo brand default) dan `zero100-mark.png` (ikon). Favicon `src/app/icon.png` + `apple-icon.png` dibuat dari ikon.
- `BrandMark` mengenali logo memanjang (rasio ≥ 1,8) → tampil utuh menggantikan teks nama; logo persegi tetap di kotak. Splash memakai logo brand, struk membatasi lebar logo.
- `themeVersion` 3: data lama di browser yang belum punya logo otomatis memakai logo default.
- **Verifikasi**: screenshot HP & desktop (beranda, menu, login, admin, kasir) tanpa error konsol.

## Alur "pilih PC dulu" + panduan client (2026-12-12)
- Beranda kini langsung layar **"Kamu di PC nomor berapa?"**: grid nomor besar per zona, bar bawah "PC kamu • Pilih menu", PC terakhir diingat (localStorage).
- Label lokasi default jadi "PC" (`themeVersion` 4 memigrasi "Kursi" → "PC"); indikator tahap jadi 4: Pilih PC → Pilih menu → Bayar → Lacak.
- Toast pindah ke atas agar tidak menutupi tombol keranjang.
- `docs/PANDUAN_DEMO.md`: panduan mencoba demo untuk client (pelanggan, kasir, owner).
- **Verifikasi**: e2e Playwright: pilih REG-05 → tambah menu → bayar → kasir terima → HP pelanggan "Dimasak", tanpa error konsol.

## Struk tercatat + tutup kasir (2026-12-12)
- Setiap cetak struk dicatat di order (`prints: [{at, by}]`, aksi `logPrint`). Cetak ke-2 dst diberi tanda **SALINAN KE-n** di kertas; modal struk menampilkan riwayat cetak.
- Admin › Ringkasan: kolom **Struk** (1× / n× ulang), klik nomor order → struk + riwayat cetak (bisa cetak ulang, tercatat atas nama owner), panel **Audit cetak ulang struk** dan **Riwayat tutup kasir**.
- Kasir › **Tutup shift**: rekap order/tunai/QRIS/void/cetak ulang sejak shift terakhir, input modal awal + uang dihitung → selisih, simpan (`closeShift`) dan cetak rekap thermal. Logika di `src/lib/shift.js`.
- Export Excel: kolom Struk Dicetak & Cetak Ulang Oleh, sheet **Tutup Kasir**. Data demo berisi riwayat cetak & shift contoh; data lama di browser dimigrasi tanpa mereset tema.
- API: `POST /orders/{id}/prints`, `GET/POST /shifts` (openapi + tabel `order_prints`, `shifts` di schema.sql).
- `docs/Panduan-Demo-ZERO100.pdf`: panduan client versi PDF.
- **Verifikasi**: e2e Playwright: order tunai → cetak → cetak ulang (SALINAN) → tutup shift (selisih) → admin melihat kolom struk, audit cetak ulang, riwayat tutup kasir, export xlsx berisi sheet Tutup Kasir; tanpa error konsol.

## Batasan yang diketahui (demo)
- Data tersimpan di browser + memori server dev; restart server = relay kosong (browser tetap punya datanya).
- Relay tidak cocok untuk serverless multi-instance → diganti backend nyata.
- Sesi disimpan di localStorage (demo maupun token mode API).
- Mode API memakai polling 3 dtk, belum push (SSE/WebSocket).
- Verifikasi mutasi masih manual oleh kasir.
