# White-Label Self-Order POS — PC Cafe & Gaming Lounge

Web app pemesanan mandiri: pelanggan scan QR di meja → pesan dari HP → bayar **QRIS dinamis** → kasir dapat notifikasi real-time → struk thermal → diantar ke kursi. Bisa dijual ke banyak outlet: logo, nama, label, dan palet warna diatur dari dasbor Owner.

## Mulai
```bash
npm install
npm run dev        # http://localhost:3000
```
| Halaman | URL |
|---|---|
| Beranda (pilih nomor PC) | `/` |
| Menu pelanggan | `/order/zero100-moi/VIP-04` |
| Login staff | `/login` |
| Kasir & dapur | `/kasir` |
| Owner | `/admin` |

Akun demo: **owner@zero100.id / owner123**, **kasir@zero100.id / kasir123**.
Uji di HP: buka `http://<IP-LAN-laptop>:3000/order/zero100-moi/REG-05`, kasir di laptop.

## Dokumentasi
- [`docs/Panduan-Demo-ZERO100.pdf`](docs/Panduan-Demo-ZERO100.pdf) — **panduan mencoba demo untuk client (PDF, siap kirim)**; sumber teks: [`docs/PANDUAN_DEMO.md`](docs/PANDUAN_DEMO.md)
- [`docs/PRD.md`](docs/PRD.md) — produk, peran, fitur
- [`docs/DESIGN.md`](docs/DESIGN.md) — sistem desain & tema white-label
- [`docs/PROGRESS.md`](docs/PROGRESS.md) — log pengerjaan per step
- [`docs/BACKEND_GUIDELINE.md`](docs/BACKEND_GUIDELINE.md) — panduan lengkap membangun backend
- [`docs/openapi.yaml`](docs/openapi.yaml) — kontrak API (Swagger)
- [`docs/schema.sql`](docs/schema.sql) — skema Postgres/Supabase + RLS

## Stack
Next.js 16 (App Router, JavaScript), CSS Modules + CSS variables, framer-motion, lucide-react, qrcode.react, xlsx, @supabase/supabase-js. Engine QRIS di `src/lib/qris/`.

> Status: frontend lengkap dengan data demo (localStorage + relay sinkron LAN). Frontend siap dicolok ke backend REST bahasa apa pun — ikuti `docs/BACKEND_GUIDELINE.md`.
# zero100pc
