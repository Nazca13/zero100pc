# PRD — White-Label Self-Order POS untuk PC Cafe & Gaming Lounge

> Status: **Frontend demo selesai** (semua alur berjalan di browser). Backend belum ada — lihat `BACKEND_GUIDELINE.md` dan `openapi.yaml`.

## 1. Ringkasan
Sistem pemesanan mandiri berbasis web untuk warnet / PC cafe / gaming lounge. Pelanggan scan QR di meja atau PC, memesan makanan dari HP, membayar dengan **QRIS dinamis** (nominal otomatis, 0% MDR), lalu kasir menerima notifikasi real-time, memverifikasi pembayaran, mencetak struk thermal, dan pelayan mengantar ke lokasi yang tepat.

Produk dijual sebagai **white-label**: setiap pembeli (tenant) cukup mengganti logo, nama, label, dan palet warna. Tidak ada kode yang perlu diubah.

## 2. Masalah yang diselesaikan
| Masalah | Solusi |
|---|---|
| Pelanggan harus berdiri dari PC dan antre di kasir | Pesan dari HP di kursi masing-masing |
| Pelayan salah antar | Lokasi terkunci dari parameter QR, badge meja besar di layar kasir dan struk |
| Biaya payment gateway 0,7–2% | QRIS statis outlet dikonversi menjadi QRIS dinamis, dana langsung ke rekening merchant |
| Kasir susah mencocokkan transfer | Kode unik Rp 1–99 di nominal + bukti transfer opsional/wajib |
| Owner sulit memantau kecurangan | Audit log void lengkap dengan kasir & alasan, laporan Excel/CSV |
| Tiap outlet ingin identitas sendiri | Customizer white-label + ekspor/impor tema |

## 3. Persona & peran
| Peran | Perangkat | Kebutuhan utama |
|---|---|---|
| **Pelanggan** | HP (tanpa install, tanpa login) | Pesan cepat, bayar tanpa ketik nominal, tahu status pesanan |
| **Kasir / Operator** | Laptop/tablet di meja kasir | Notifikasi suara, verifikasi bayar, cetak struk, kelola stok, order tunai |
| **Owner / Super Admin** | Laptop/HP | Brand & tema, menu, meja + QR, akun staff, pengaturan, laporan keuangan |

## 4. Alur utama (end-to-end)
1. Pelanggan scan stiker QR → `/order/{tenantSlug}/{tableCode}`. Lokasi terkunci.
2. Pilih menu, varian (level pedas, es/panas), catatan dapur → keranjang.
3. Checkout → sistem membuat **QRIS dinamis** (subtotal + layanan + pajak + kode unik), timer kedaluwarsa.
4. Pelanggan bayar via m-Banking/e-Wallet → (opsional) unggah bukti → **Saya Sudah Bayar**.
5. Kasir menerima alarm + banner real-time → cek mutasi → **Terima & Cetak Struk** (atau Tolak + alasan).
6. Dapur memasak → **Siap Antar** → pelayan antar → **Selesai Diantar**.
7. Tracker pelanggan berubah live di setiap tahap.

## 5. Ruang lingkup fitur
### 5.1 Pelanggan (mobile-first, juga mode tablet/kiosk dengan panel pesanan di kanan)
- Auto-detect & lock meja/ruangan dari URL QR; halaman error bila kode tidak dikenal.
- Storefront white-label: logo, nama, warna, font, label lokasi (Kursi/Meja/PC/Ruangan).
- Kategori bergambar ikon + jumlah item, pencarian, kartu menu berfoto, badge stok habis real-time.
- Sheet item: foto besar, varian wajib, catatan dapur (bisa dimatikan Owner), stepper jumlah (batas maks).
- Keranjang: rincian subtotal, biaya layanan, pajak, minimum order.
- Checkout QRIS dinamis + timer + salin nominal + unggah bukti (opsional/wajib).
- Tracker 4 tahap live + toast perubahan status; pesan saat ditolak.
- Toko tutup (manual atau jadwal) → menu terkunci + pesan custom.

### 5.2 Kasir & Kitchen Display
- Papan 3 kolom: Perlu Verifikasi / Sedang Diproses / Siap Antar & Riwayat.
- Strip "Lokasi aktif" (semua meja dengan pesanan berjalan).
- Alarm Web Audio (dapat dibisukan, opsi ulang tiap 15 detik), banner flash.
- Modal verifikasi: nominal yang harus dicek di mutasi, rincian biaya, bukti transfer, checklist wajib sebelum terima.
- Tolak dengan alasan preset/bebas (masuk audit log).
- Checklist item untuk dapur, catatan dapur disorot.
- Struk thermal 58/80mm, cetak ulang, auto-print.
- Order manual tunai (pilih meja, varian, uang diterima, kembalian).
- Kelola stok cepat (toggle tersedia/habis) → sinkron ke pelanggan.

### 5.3 Owner
- **Ringkasan & Laporan**: omzet kotor/bersih, QRIS vs tunai, void, grafik per hari, jam ramai, menu terlaris, tabel transaksi terfilter, audit void, ekspor `.xlsx` (5 sheet) & `.csv`, rentang tanggal bebas.
- **Tampilan & Brand**: logo (drag & drop), nama, tagline, alamat struk, label, 6 preset tema, warna custom (utama/latar/permukaan/teks per mode), mode terang/gelap/otomatis, sudut, font, cek kontras WCAG, ekspor/impor tema JSON, pratinjau langsung.
- **Pembayaran QRIS**: string QRIS statis + validasi CRC, baca dari gambar (drag & drop), contoh QRIS dinamis.
- **Meja & QR Sticker**: tambah/hapus per zona, alamat dasar QR (untuk LAN/domain), unduh PNG per meja / semua, cetak lembar stiker.
- **Manajemen Menu**: CRUD menu, foto (drag & drop), varian + harga tambahan, kategori (tambah/hapus/urutkan dengan drag).
- **Akun & Akses**: tambah/ubah/nonaktifkan/hapus akun, peran Owner/Kasir, proteksi owner terakhir.
- **Pengaturan**: status toko, jadwal, estimasi saji, minimum order, maks porsi, catatan dapur, batas waktu QRIS, kode unik, wajib bukti, biaya layanan (%/tetap), pajak, alarm berulang, auto-print, ukuran kertas, logo/alamat di struk, awalan nomor pesanan, profil sendiri, backup/restore/reset.

## 6. Kebutuhan non-fungsional
- **Tanpa install**: web murni, ringan di HP pelanggan, tidak membebani PC gaming.
- **Real-time**: perubahan status < 2 detik (demo: BroadcastChannel + relay polling 1,5 dtk; produksi: WebSocket/Supabase Realtime).
- **Aksesibilitas**: kontras WCAG AA dijaga otomatis oleh mesin tema, fokus keyboard terlihat, `prefers-reduced-motion` dihormati.
- **Responsif**: 375 / 768 / 1080 / 1440 px.
- **Keamanan (produksi)**: harga & total dihitung server, RLS per tenant, bukti transfer di storage privat, audit log tidak bisa dihapus kasir.

## 7. Di luar cakupan versi ini
- Verifikasi mutasi otomatis via API bank (masih manual oleh kasir).
- Multi-outlet dalam satu akun owner (skema sudah siap via `tenants`).
- Billing langganan untuk pembeli white-label.
- Aplikasi native / printer Bluetooth langsung (saat ini via dialog cetak browser).

## 8. Metrik keberhasilan
- Waktu dari "Saya Sudah Bayar" → "Diterima" < 60 detik.
- Pesanan salah antar → 0 (lokasi terkunci).
- ≥ 80% transaksi lewat QRIS dinamis.
- Selisih kas harian vs laporan = 0.
