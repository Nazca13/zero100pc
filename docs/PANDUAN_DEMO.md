by# Panduan Mencoba Demo — ZERO100 Self-Order

Pelanggan memesan makanan dari HP tanpa harus berdiri dari PC: **pilih nomor PC → pilih menu → bayar QRIS → makanan diantar**. Kasir menerima notifikasi secara langsung, dan Owner memantau semuanya dari dasbor.

Panduan ini memandu Anda mencoba ketiga peran tersebut dalam ±10 menit.

---

## Persiapan

| Yang dibutuhkan | Keterangan |
|---|---|
| 1 HP | Untuk berperan sebagai **pelanggan** |
| 1 laptop | Untuk berperan sebagai **kasir** / **owner** |
| Alamat demo | Link yang kami kirimkan (contoh: `http://192.168.1.10:3000`) |

> Kalau hanya punya satu perangkat, buka dua tab di browser yang sama: tab 1 untuk pelanggan, tab 2 untuk kasir.

**Akun demo**

| Peran | Email | Password |
|---|---|---|
| Owner | `owner@zero100.id` | `owner123` |
| Kasir | `kasir@zero100.id` | `kasir123` |

Di halaman login ada bagian **Masuk cepat untuk demo** sehingga tidak perlu mengetik.

---

## Skenario 1 — Pelanggan memesan (di HP)

1. **Buka alamat demo** di HP. Halaman pertama langsung menanyakan *"Kamu di PC nomor berapa?"*.
2. **Ketuk nomor PC**, misalnya **REG-05**. Nomor yang dipilih muncul di bar bawah, lalu ketuk **Pilih menu**.
   - Di lapangan, pelanggan cukup *scan stiker QR* di meja dan langsung masuk ke langkah 3 tanpa memilih nomor.
3. **Pilih menu.** Coba *Mie Pedas Level 1–5* → pilih level pedas → tulis catatan untuk dapur (opsional) → **Tambah ke Keranjang**.
4. Ketuk **Lanjut bayar** → periksa pesanan → **Bayar via QRIS**.
5. Halaman bayar menampilkan **QRIS dinamis** dengan nominal yang sudah terisi otomatis dan batas waktu bayar.
   - *Di demo ini tidak ada uang yang ditransfer.* Langsung ketuk **Saya Sudah Bayar**.
6. Pelanggan masuk ke halaman **Lacak pesanan** dengan status *Menunggu Verifikasi Kasir*. **Biarkan halaman ini terbuka.**

## Skenario 2 — Kasir menerima pesanan (di laptop)

1. Buka `alamat-demo/login` → **Kasir** di bagian *Masuk cepat untuk demo*.
2. Pesanan dari HP muncul di kolom **Perlu Verifikasi**, disertai **bunyi alarm**.
   > Browser baru mengizinkan suara setelah ada klik. Klik tombol **Aktifkan suara** di kanan atas kalau alarm belum terdengar.
3. Klik **Cek Pembayaran** → centang *"Saya sudah cek mutasi…"* → **Terima & Cetak Struk**.
4. Lihat HP pelanggan: status otomatis berubah menjadi **Pesanan Diterima & Dimasak**.
5. Di kasir, klik **Siap Antar** lalu **Selesai Diantar**. Status di HP pelanggan ikut berubah di setiap langkah.

Fitur kasir lain yang bisa dicoba:
- **Tolak** pesanan dengan alasan (pelanggan langsung melihat alasannya).
- **Order tunai** untuk pelanggan yang memesan langsung di kasir.
- **Kelola stok** untuk menandai menu yang habis. Menu tersebut langsung tidak bisa dipesan di HP pelanggan.
- **Cetak struk** ukuran 58 mm / 80 mm untuk printer thermal. Setiap cetak tercatat (waktu & nama kasir). Cetak ulang otomatis diberi tanda **SALINAN** supaya tidak bisa dipakai klaim dua kali.
- **Tutup shift** di akhir jaga: sistem menghitung tunai, QRIS, void, dan jumlah cetak ulang. Kasir memasukkan uang yang ada di laci, lalu sistem menunjukkan **selisih**-nya. Rekap bisa dicetak dan langsung terkirim ke Owner.

## Skenario 3 — Owner mengatur bisnis (di laptop)

Keluar dari akun kasir → **Owner** di bagian *Masuk cepat untuk demo*.

| Menu | Yang bisa dicoba |
|---|---|
| **Ringkasan & Laporan** | Omzet, jam ramai, menu terlaris, riwayat transaksi. **Klik nomor order** untuk melihat struknya dan berapa kali dicetak. Ada juga **Riwayat tutup kasir** (selisih uang laci per kasir) dan **Audit cetak ulang struk**. **Export Excel / CSV** (termasuk sheet Tutup Kasir). |
| **Tampilan & Brand** | Ganti logo, warna, preset tema (terang/gelap), dan label. Semua halaman langsung ikut berubah. |
| **Pembayaran QRIS** | Masukkan QRIS statis outlet. Sistem otomatis membuatnya dinamis dengan nominal per pesanan. |
| **Meja & QR Sticker** | Tambah atau hapus nomor PC dan cetak stiker QR untuk ditempel di setiap meja. |
| **Manajemen Menu** | Tambah menu, foto, harga, varian (level pedas, es/panas), stok, urutan kategori. |
| **Akun & Akses** | Buat akun kasir baru. |
| **Pengaturan** | Biaya layanan, pajak, jam buka, alarm, ukuran kertas struk, backup data. |

> Coba ganti **warna utama** di *Tampilan & Brand*, lalu lihat HP pelanggan. Tampilannya ikut berubah. Satu sistem ini bisa dipakai untuk banyak outlet dengan brand masing-masing (white-label).

---

## Catatan versi demo

- Semua data (menu, pesanan, laporan) adalah **data contoh**. Foto menu hanya ilustrasi.
- Pembayaran QRIS **tidak memotong saldo**. Tombol *Saya Sudah Bayar* hanya menyimulasikan pembayaran.
- Data tersimpan di browser masing-masing perangkat. Untuk kembali ke kondisi awal: **Owner → Pengaturan → Reset ke data demo**.
- Versi produksi akan memakai server dan database sungguhan, sehingga data aman dan tersinkron di semua perangkat.

Ada pertanyaan atau ingin menyesuaikan sesuatu? Hubungi kami.

---

<details>
<summary><b>Untuk tim teknis: menjalankan demo di laptop</b></summary>

```bash
npm install
npm run build && npm start     # http://localhost:3000
```

Supaya HP bisa ikut mencoba, sambungkan HP dan laptop ke **Wi-Fi yang sama**, lalu buka `http://<IP-laptop>:3000` di HP. IP laptop bisa dilihat dengan perintah `ipconfig getifaddr en0` (macOS) atau `ipconfig` (Windows).

Link langsung per PC (isi QR stiker): `http://<IP-laptop>:3000/order/zero100-moi/REG-05`

</details>
