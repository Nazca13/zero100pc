# BACKEND GUIDELINE

Panduan membangun backend untuk White-Label Self-Order POS. Frontend (Next.js) **sudah selesai dan siap dicolok**: backend boleh ditulis dengan bahasa apa pun (Go, PHP/Laravel, Node/NestJS, Python/FastAPI, Rust, Java, dst.). Selama endpoint mengikuti kontrak, tidak ada satu pun komponen frontend yang perlu diubah.

| Dokumen | Isi |
|---|---|
| [`openapi.yaml`](./openapi.yaml) | Kontrak API (sumber kebenaran untuk path, body, respons) |
| [`schema.sql`](./schema.sql) | Contoh skema Postgres multi-tenant (RLS, trigger status, audit) |
| Dokumen ini | Cara membangun, aturan bisnis, urutan kerja, cara menguji |

---

## 0. Ringkasnya (5 langkah)

1. Buat database dari `schema.sql` (atau terjemahkan ke DB pilihanmu).
2. Implementasikan endpoint sesuai urutan milestone di §5.
3. Ikuti aturan bisnis di §6–§9 (harga, kode unik, status, QRIS). Ini bagian yang **wajib benar**.
4. Di frontend: salin `.env.example` → `.env.local`, isi `NEXT_PUBLIC_API_URL=https://api-kamu/v1`, lalu `npm run build && npm start`.
5. Jalankan skenario uji di §13. Semua lulus = siap rilis.

---

## 1. Menjalankan frontend

```bash
npm install
npm run dev            # http://localhost:3000 (bisa diakses dari HP via IP LAN)
npm run build && npm start
npm run lint
npm run check:api      # self-check helper klien REST
```

| Mode | Kapan aktif | Data |
|---|---|---|
| Demo | `NEXT_PUBLIC_API_URL` kosong | Seed + localStorage + relay `/api/sync` (memori server) |
| API | `NEXT_PUBLIC_API_URL` diisi | Semua dari backend kamu |

Akun demo (mode demo saja): `owner@zero100.id / owner123`, `kasir@zero100.id / kasir123`.

Variabel lingkungan (lihat `.env.example`):
```
NEXT_PUBLIC_API_URL=              # backend REST kamu. Kosong = mode demo
NEXT_PUBLIC_SUPABASE_URL=         # opsional, hanya bila auth lewat Supabase dan API_URL kosong
NEXT_PUBLIC_SUPABASE_ANON_KEY=
```
Variabel `NEXT_PUBLIC_*` ditanam saat build. Setelah mengubahnya, wajib `npm run build` ulang.

### Peta folder frontend
```
src/
  app/
    page.js                         Beranda (denah kursi + menu)
    login/                          Login staff
    order/[tenantSlug]/[tableCode]/ Storefront pelanggan (+ /checkout)
    kasir/                          Kitchen display / kasir
    admin/                          Dasbor owner (7 tab)
    api/sync/route.js               Relay demo lintas perangkat (tidak dipakai di mode API)
    template.js                     Transisi halaman
  components/{home,order,kasir,admin,ui}/
  context/PosDemoContext.js         Satu-satunya data layer. Mode demo ATAU mode API (otomatis dari env)
  data/mockData.js                  Seed demo, konstanta status, zona, preset tema, default settings
  lib/
    api.js                          ★ Klien REST: semua endpoint, error, token, upload, diff event
    auth.js / demoSupabase.js       Auth: REST /auth/login → Supabase → demo (urutan prioritas)
    qrisAdapter.js + qris/          Engine QRIS statis → dinamis (TLV + CRC16)
    pricing.js                      Hitung layanan/pajak/kode unik, jam buka
    report.js                       Agregasi laporan + ekspor xlsx/csv
    brandTheme.js                   Mesin tema white-label
    cartStore.js                    Keranjang per meja (tetap di browser, tidak perlu backend)
docs/                               PRD, DESIGN, PROGRESS, BACKEND_GUIDELINE, openapi.yaml, schema.sql
```

### Di mana frontend memanggil backend

| File | Peran |
|---|---|
| `src/lib/api.js` | **Satu-satunya tempat** path endpoint ditulis (objek `api`). Kalau rute backend beda, ubah di sini saja. |
| `src/context/PosDemoContext.js` | Data layer. Memuat data awal, polling, update optimistik, rollback saat error. |
| `src/lib/auth.js` | Login: REST `/auth/login` → Supabase → demo (urutan prioritas). |
| `src/components/order/Checkout.jsx` | Meminta sesi bayar ke server (`POST /checkout`) dan menampilkan QR dari `qrisPayload`. |

---

## 2. Konvensi kontrak (berlaku untuk semua endpoint)

| Hal | Aturan |
|---|---|
| Base URL | Bebas, contoh `https://api.outlet.id/v1`. Frontend menambahkan path dari `openapi.yaml`. |
| Format | JSON, `Content-Type: application/json`. Kecuali `POST /uploads` (multipart). |
| Nama field | **camelCase** persis seperti OpenAPI (`tableCode`, `serviceFee`, `createdAt`). Kolom DB boleh snake_case, petakan di layer respons. |
| Uang | **Integer Rupiah**, tanpa desimal. `15000`, bukan `15000.00` atau `"15.000"`. |
| Waktu | ISO 8601 UTC, contoh `2026-12-12T08:30:00.000Z`. Tanggal filter: `YYYY-MM-DD`. |
| ID order | String `{orderPrefix}-{seq 4 digit}`, contoh `Z100-0154`. |
| ID lain | String bebas (UUID disarankan). Menu boleh `m01` atau UUID. |
| Kategori | Dikenali lewat **nama** (unik per tenant). |
| Auth staff | Header `Authorization: Bearer <accessToken>`. |
| Endpoint publik | `/public/*` tanpa token. |
| Respons sukses tanpa isi | `204 No Content`. |
| CORS | Izinkan origin frontend, header `Authorization, Content-Type`, metode `GET, POST, PUT, PATCH, DELETE, OPTIONS`. |

### Format error (wajib, semua status ≥ 400)

```json
{ "code": "STORE_CLOSED", "message": "Dapur sedang istirahat sebentar.", "details": {} }
```

- `message` **ditampilkan langsung ke pengguna** sebagai toast. Tulis dalam Bahasa Indonesia yang jelas dan berisi arahan.
- `code` stabil, UPPER_SNAKE_CASE, untuk logika/log.
- Bila body bukan JSON, frontend menampilkan `Permintaan gagal (<status>)`.

| HTTP | Kapan | Contoh `code` |
|---|---|---|
| 400 | Body tidak bisa dibaca | `BAD_REQUEST` |
| 401 | Token tidak ada/invalid, login salah | `UNAUTHORIZED`, `BAD_CREDENTIALS` |
| 403 | Peran tidak cukup, akun nonaktif | `FORBIDDEN`, `ACCOUNT_DISABLED` |
| 404 | Tenant/meja/order/menu tidak ada | `NOT_FOUND` |
| 409 | Konflik status/data | `STORE_CLOSED`, `INVALID_TRANSITION`, `ITEM_SOLD_OUT`, `CATEGORY_IN_USE`, `DUPLICATE` |
| 410 | Sesi bayar kedaluwarsa | `CHECKOUT_EXPIRED` |
| 413 | File terlalu besar | `FILE_TOO_LARGE` |
| 422 | Validasi gagal | `VALIDATION`, `MIN_ORDER`, `QTY_LIMIT`, `PROOF_REQUIRED`, `INVALID_QRIS` |
| 429 | Rate limit | `RATE_LIMITED` |

---

## 3. Arsitektur yang disarankan

```
HTTP handler  →  validasi input (skema)  →  service (aturan bisnis)  →  repository (DB)
                                              │
                                              └→ event bus (opsional: SSE/WebSocket)
```

- **Multi-tenant sejak awal.** Setiap tabel punya `tenant_id`. Tenant staff diambil dari token, **bukan** dari body/query. Tenant publik diambil dari `{slug}` di URL.
- **Harga, total, nomor order, kode unik, payload QRIS hanya dibuat server.** Client tidak pernah dipercaya untuk angka.
- **Transaksi DB** untuk: buat order (nomor urut + insert order + item + event), ubah status (cek transisi + update + event).
- Simpan `orders` dan `order_items` sebagai **snapshot** (nama + harga saat itu). Laporan tetap benar walau menu diubah/dihapus.
- Log setiap request dengan `tenant_id`, `user_id`, `orderId` bila ada.

Contoh struktur folder (bahasa apa pun):
```
cmd|app/            entrypoint, routing, middleware (auth, CORS, rate limit, error → JSON)
internal|src/
  tenant/           brand, settings, qris
  catalog/          categories, menu items, tables
  ordering/         checkout, orders, status machine, pricing, unique code
  qris/             port src/lib/qris (TLV + CRC16)
  users/            auth, profiles
  files/            uploads (object storage)
  reports/          (opsional) agregasi
migrations/         dari docs/schema.sql
tests/
```

---

## 4. Model data

Rujukan lengkap: `schema.sql`. Pemetaan ke JSON:

| Tabel | JSON (OpenAPI) | Catatan |
|---|---|---|
| `tenants.slug` | `slug` | Dipakai di URL QR `/order/{slug}/{tableCode}` |
| `tenants.brand` (jsonb) | `Brand` | Simpan apa adanya (frontend menambah field baru tanpa migrasi) |
| `tenants.settings` (jsonb) | `Settings` | Lihat §8 untuk validasi |
| `tenants.qris_static` | `staticQris` | Hanya dikirim ke staff (`GET /tenant`) |
| `tenants.order_seq` | — | Counter nomor order, naik dalam transaksi |
| `tables (tenant_id, code)` | `Table {code, zone}` | `zone`: `reguler, vip, couple, team` |
| `categories.name`, `sort` | `string[]` terurut | Urutan = hasil drag & drop |
| `menu_items` | `MenuItem` | `description` → `desc`, `image_url` → `image`, `category_id` → `category` (nama) |
| `profiles` | `User {id, name, email, role, active}` | Email dari tabel auth |
| `checkout_sessions` | `CheckoutSession` | Sekali pakai (`consumed_at`) |
| `orders` + `order_items` | `Order` | `unit_price` → `price`, `handled_name` → `handledBy`, `proof_path` → `proof` (signed URL) |
| `order_events` | — | Audit append-only, tidak bisa dihapus kasir |

Bentuk `variants` menu (jsonb):
```json
[{ "id": "level", "label": "Level Pedas", "required": true,
   "options": [{ "id": "1", "label": "Level 1", "price": 0 }, { "id": "5", "label": "Level 5", "price": 2000 }] }]
```
`picks` di keranjang = `{ "<groupId>": "<optionId>" }`, contoh `{ "level": "5", "suhu": "es" }`.

---

## 5. Urutan implementasi (milestone)

Kerjakan berurutan. Setiap milestone bisa langsung dicek di frontend.

| # | Endpoint | Cek di frontend |
|---|---|---|
| **M1 Storefront baca** | `GET /public/tenants/{slug}`, `GET /public/tenants/{slug}/tables`, `GET /public/tenants/{slug}/menu`, `GET /public/tenants/{slug}/tables/{code}` | Beranda tampil nama, denah, menu dari DB |
| **M2 Auth** | `POST /auth/login`, `GET /auth/me`, `PATCH /auth/me` | Login owner → masuk `/admin`, kasir → `/kasir` |
| **M3 Pesan QRIS** | `POST /public/tenants/{slug}/checkout`, `POST /uploads` (kind `proof`), `POST /public/tenants/{slug}/orders`, `GET /public/orders/{id}` | Bayar → layar "Menunggu Verifikasi Kasir" |
| **M4 Kasir** | `GET /orders`, `PATCH /orders/{id}/status`, `POST /orders/{id}/void`, `POST /orders/manual`, `PATCH /menu-items/{id}/availability` | Alarm kasir, terima, status sampai ke HP, stok habis terkunci |
| **M5 Owner** | `GET /tenant`, `PATCH /tenant/brand`, `PATCH /tenant/settings`, `PUT /tenant/qris`, CRUD `/tables`, `/categories`, `/menu-items`, `/users`, `POST /uploads` (logo/menu/qris) | Semua tab admin tersimpan setelah reload |
| **M6 Backup** | `GET /backup`, `POST /backup/restore` | Pulihkan file backup dari tab Pengaturan |
| Opsional | `GET /reports/*`, push realtime (§11) | Frontend sudah menghitung laporan sendiri dari `GET /orders` |

### Yang dipanggil frontend saat memuat

| Siapa | Panggilan |
|---|---|
| Pelanggan (tanpa token) | `GET /public/tenants/{slug}`, `/tables`, `/menu`, lalu `GET /public/orders/{id}?token=` untuk tiap pesanan miliknya |
| Staff (ada token) | `GET /tenant`, `GET /tables`, `GET /categories`, `GET /public/tenants/{slug}/menu`, `GET /orders?from=<14 hari lalu>&limit=500`, `GET /users` |

`GET /users` untuk kasir boleh 403; frontend mengabaikannya.

### Aksi di UI → endpoint

| Aksi di context | Endpoint |
|---|---|
| muat awal pelanggan | `GET /public/tenants/{slug}`, `GET /public/tenants/{slug}/tables`, `GET /public/tenants/{slug}/menu` |
| muat awal staff | `GET /tenant`, `GET /tables`, `GET /categories`, `GET /public/tenants/{slug}/menu`, `GET /orders?from=…&limit=500`, `GET /users` (403 untuk kasir diabaikan) |
| buka halaman bayar | `POST /public/tenants/{slug}/checkout` → `checkoutId`, `uniqueCode`, `total`, `qrisPayload`, `expiresAt` |
| `placeOrder` (QRIS, pelanggan) | `POST /uploads` (bukti, opsional) lalu `POST /public/tenants/{slug}/orders` → `{ order, publicToken }` |
| tracker pelanggan | `GET /public/orders/{id}?token={publicToken}` |
| `placeOrder` (tunai, kasir) | `POST /orders/manual` |
| `setOrderStatus` | `PATCH /orders/{id}/status` |
| `cancelOrder` | `POST /orders/{id}/void` |
| `toggleStock` | `PATCH /menu-items/{id}/availability` |
| `upsertMenuItem` / `deleteMenuItem` | `POST /menu-items`, `PUT/DELETE /menu-items/{id}` |
| `addCategory` / `removeCategory` / `moveCategory` | `POST /categories`, `DELETE /categories/{name}`, `PUT /categories/order` `{ names }` |
| `addTable` / `removeTable` | `POST /tables`, `DELETE /tables/{code}` |
| `upsertUser` / `deleteUser` | `POST /users`, `PATCH/DELETE /users/{id}` |
| `updateBrand` / `updateLabels` | `PATCH /tenant/brand` (objek brand lengkap) |
| `updateSettings` | `PATCH /tenant/settings` (objek settings lengkap) |
| simpan QRIS statis | `PUT /tenant/qris` |
| `restoreBackup` | `POST /backup/restore` |
| laporan & ekspor | dihitung di client dari `orders` (`lib/report.js`); `GET /reports/*` opsional |

`GET /categories` boleh mengembalikan string atau objek `{ id, name, sort }`; frontend memakai `name`.

### Perilaku klien di mode API
- **Optimistik**: layar berubah dulu, request menyusul. Bila server menolak, `message` error tampil sebagai toast dan data dimuat ulang dari server.
- Edit beruntun (nama brand, warna, settings) digabung jadi satu `PATCH` berisi **objek lengkap** tiap 500 ms.
- Gambar diunggah ke `POST /uploads` dulu; yang disimpan hanya URL.
- `placeOrder` menunggu respons server (nomor & total resmi dari server).
- Tombol "Reset ke data demo" dan login cepat demo disembunyikan.

---

## 6. Alur pesanan & mesin status

```
Pelanggan                           Server                                   Kasir
─────────                           ──────                                   ─────
buka /checkout ───── POST /checkout ─→ hitung harga, kode unik, QRIS
                 ←── CheckoutSession (checkoutId, total, qrisPayload, expiresAt)
scan & bayar di e-wallet
(opsional) upload bukti ─ POST /uploads kind=proof + checkoutId
"Saya Sudah Bayar" ─ POST /orders {checkoutId, proofUrl} ─→ order PENDING_VERIFICATION
                 ←── { order, publicToken }                 ── (polling/push) ──→ alarm + banner
                                                                              cek mutasi bank
                                         PATCH status PREPARING ←──────────── "Terima & Cetak"
tracker berubah ←── GET /public/orders/{id}?token
                                         PATCH status DELIVERING ←─────────── "Siap Antar"
                                         PATCH status COMPLETED  ←─────────── "Selesai"
```

### Transisi yang sah

| Dari | Ke | Endpoint | Siapa |
|---|---|---|---|
| (baru, QRIS) | `PENDING_VERIFICATION` | `POST /public/tenants/{slug}/orders` | pelanggan |
| (baru, tunai) | `PREPARING` | `POST /orders/manual` | kasir/owner |
| `PENDING_VERIFICATION` | `PREPARING` | `PATCH /orders/{id}/status` | kasir/owner |
| `PREPARING` | `DELIVERING` | `PATCH /orders/{id}/status` | kasir/owner |
| `DELIVERING` | `COMPLETED` | `PATCH /orders/{id}/status` | kasir/owner |
| `PENDING_VERIFICATION`, `PREPARING` | `CANCELLED` | `POST /orders/{id}/void` (`reason` wajib, ≥ 3 huruf) | kasir/owner |

Selain tabel di atas → `409 INVALID_TRANSITION`. Setiap perubahan:
- set `updated_at`, `handled_by` (id user), `handled_name` (nama user) — frontend menampilkan `handledBy` sebagai nama kasir;
- tulis satu baris ke `order_events` (from, to, reason, actor) dalam transaksi yang sama.

Mengirim status yang sama dengan status sekarang boleh dianggap sukses (idempoten, kembalikan order).

---

## 7. Perhitungan harga (wajib sama persis)

Sumber rujukan: `src/lib/pricing.js` dan `src/lib/menuUtils.js`.

```
untuk setiap item di keranjang:
    menu      = ambil menu (tenant sama, available = true)        → 409 ITEM_SOLD_OUT bila habis
    extra     = jumlah option.price untuk tiap picks[groupId] yang cocok
    group required tanpa pick                                     → 422 VALIDATION
    unitPrice = menu.price + extra
    label     = gabungan option.label dengan " • "                → variantLabel
    lineTotal = unitPrice × qty

subtotal = Σ lineTotal
service  = serviceType == "percent" ? round(subtotal × serviceValue / 100)
         : serviceType == "fixed"   ? serviceValue
         : 0
tax      = round((subtotal + service) × taxPercent / 100)
total    = subtotal + service + tax + uniqueCode
```

- `round` = pembulatan setengah ke atas ke Rupiah terdekat (`Math.round` di JS).
- Contoh: subtotal 50.000, layanan 5%, pajak 10%, kode unik 37 → service 2.500, tax 5.250, total **57.787**.

Validasi keranjang (`POST /checkout` dan `POST /orders/manual`):

| Aturan | Error |
|---|---|
| Toko tutup (§8) — hanya untuk checkout pelanggan | `409 STORE_CLOSED`, `message` = `settings.closedMessage` |
| `items` kosong | `422 VALIDATION` |
| `tableCode` tidak ada di tenant | `404 NOT_FOUND` |
| `qty < 1` atau `qty > maxQtyPerItem` | `422 QTY_LIMIT` |
| `subtotal < minOrder` (bila `minOrder > 0`) | `422 MIN_ORDER` |
| `note` terisi saat `allowNotes = false`, atau > 120 karakter | `422 VALIDATION` |

---

## 8. Settings & jam buka

### Validasi `PATCH /tenant/settings`

Frontend mengirim **objek settings lengkap** (digabung tiap 500 ms). Simpan yang valid, tolak dengan 422 bila tidak.

| Field | Tipe | Aturan | Default |
|---|---|---|---|
| `storeOpen` | bool | — | `true` |
| `closedMessage` | string | ≤ 200 | `Dapur sedang istirahat…` |
| `useSchedule` | bool | — | `false` |
| `openTime`, `closeTime` | `"HH:MM"` | 00:00–23:59, tutup boleh lewat tengah malam | `10:00`, `03:00` |
| `prepMinutes` | int | 0–240 | 8 |
| `minOrder` | int | ≥ 0 | 0 |
| `maxQtyPerItem` | int | 1–99 | 20 |
| `allowNotes` | bool | — | `true` |
| `paymentWindowMin` | int | 1–60 | 15 |
| `uniqueCode` | bool | — | `true` |
| `uniqueMax` | int | 1–999 | 99 |
| `requireProof` | bool | — | `false` |
| `serviceType` | enum | `none`, `percent`, `fixed` | `none` |
| `serviceValue` | number | ≥ 0; ≤ 100 bila `percent` | 0 |
| `taxPercent` | number | 0–100 | 0 |
| `soundRepeat`, `autoPrint`, `receiptShowLogo`, `receiptShowAddress` | bool | — | — |
| `defaultPaper` | int | `58` atau `80` | 58 |
| `orderPrefix` | string | `^[A-Z0-9]{1,6}$` | `Z100` |

### Apakah toko buka?

```
buka = storeOpen
       && (!useSchedule || jamSekarang dalam [openTime, closeTime))
jika openTime <= closeTime : open <= t < close
jika openTime >  closeTime : t >= open  ATAU  t < close     (lewat tengah malam)
```

- Hitung `t` di **zona waktu tenant** (mis. `Asia/Jakarta`), bukan zona server. Simpan zona di `tenants.settings.timezone` atau kolom sendiri.
- `GET /public/tenants/{slug}` mengembalikan hasilnya sebagai `isOpen`. Frontend mempercayai `isOpen` dan mengunci menu bila `false`.
- Settings publik (`PublicTenant.settings`) **tidak boleh** berisi `orderPrefix`, `staticQris`, atau data staff.

---

## 9. Checkout, kode unik, QRIS

### `POST /public/tenants/{slug}/checkout`

1. Validasi & hitung harga (§7).
2. Pilih `uniqueCode` (bila `settings.uniqueCode`): angka acak `1..uniqueMax` sehingga **total** tidak sama dengan total QRIS lain yang masih `PENDING_VERIFICATION` atau sesi checkout aktif di tenant itu. Coba ulang beberapa kali; bila penuh → `409 DUPLICATE`. (`schema.sql` punya unique index `orders_pending_unique_code` sebagai pengaman terakhir.) Bila `uniqueCode = false` → 0.
3. Buat payload QRIS dinamis dari `tenants.qris_static` dengan nominal `total` (lihat bawah).
4. Simpan `checkout_sessions` (snapshot item + angka), `expires_at = now + paymentWindowMin`.
5. Balas `201`:
```json
{ "checkoutId": "5b1c…", "previewOrderId": "Z100-0155", "subtotal": 50000, "serviceFee": 2500,
  "tax": 5250, "uniqueCode": 37, "total": 57787, "qrisPayload": "000201010212…6304ABCD",
  "expiresAt": "2026-12-12T08:45:00.000Z" }
```

Frontend memanggil ulang checkout setiap isi keranjang berubah atau tombol "Buat ulang QR" ditekan. Sesi lama cukup dibiarkan kedaluwarsa.

### `POST /public/tenants/{slug}/orders`

| Kondisi | Hasil |
|---|---|
| `checkoutId` tidak ada / tenant lain | `404` |
| Sudah dipakai (`consumed_at`) | `409 DUPLICATE` |
| Lewat `expires_at` | `410 CHECKOUT_EXPIRED` |
| `requireProof = true` dan `proofUrl` kosong | `422 PROOF_REQUIRED` |
| Toko sudah tutup | `409 STORE_CLOSED` |
| Item jadi habis sejak checkout | `409 ITEM_SOLD_OUT` |
| OK | Dalam satu transaksi: `order_seq += 1`, id = `{orderPrefix}-{seq:04}`, insert order (`PENDING_VERIFICATION`, `method QRIS`, `source CUSTOMER`) + items + event, set `consumed_at`. Balas `201 { order, publicToken }`. |

`publicToken` = string acak ≥ 128 bit. Tanpa token yang cocok, `GET /public/orders/{id}` harus `404` (jangan bocorkan keberadaan order).

### Membuat QRIS dinamis (port dari `src/lib/qris/`)

Kode JS di `src/lib/qris/` murni tanpa dependensi, mudah diterjemahkan:

1. Validasi string statis: struktur TLV (`tag 2 digit` + `panjang 2 digit` + `nilai`) dan CRC tag `63` cocok. Gagal → `422 INVALID_QRIS` (juga untuk `PUT /tenant/qris`).
2. Parse TLV level atas, lalu bangun ulang:
   - tag `01` diganti `12` (dinamis);
   - buang tag `54`, `55`, `56`, `57`, `63` lama;
   - sisipkan `54` = nominal (string angka, mis. `57787`) tepat **sebelum** tag `58`.
3. Gabungkan, tambah `"6304"`, hitung **CRC16-CCITT (poly `0x1021`, init `0xFFFF`, tanpa reflect, tanpa xorout)** atas seluruh string itu, tulis 4 digit hex huruf besar.

Vektor uji (output backend harus **identik byte per byte**):

| | Nilai |
|---|---|
| Statis (input) | `00020101021126560014ID.CO.QRIS.WWW0115ID10234567890120208936000000303UMI51440014ID.CO.QRIS.WWW0215ID10234567890120303UMI5204581253033605802ID5915ZERO100 PC CAFE6006MALANG61056514563048205` |
| Nominal 57787 | `00020101021226560014ID.CO.QRIS.WWW0115ID10234567890120208936000000303UMI51440014ID.CO.QRIS.WWW0215ID10234567890120303UMI5204581253033605405577875802ID5915ZERO100 PC CAFE6006MALANG61056514563043F85` |
| Nominal 15000 | `00020101021226560014ID.CO.QRIS.WWW0115ID10234567890120208936000000303UMI51440014ID.CO.QRIS.WWW0215ID10234567890120303UMI5204581253033605405150005802ID5915ZERO100 PC CAFE6006MALANG61056514563048A20` |

String statis di atas hanya contoh (merchant fiktif, CRC valid), sama dengan `DEMO_STATIC_QRIS` di `src/lib/qrisAdapter.js`.

---

## 10. Auth & otorisasi

### Login
`POST /auth/login {email, password}` →
```json
{ "accessToken": "<jwt atau token opaque>", "user": { "id": "u1", "name": "Dimas", "email": "owner@outlet.id", "role": "owner" } }
```
- Salah → `401 BAD_CREDENTIALS` "Email atau kata sandi salah". Akun nonaktif → `403 ACCOUNT_DISABLED`.
- Hash kata sandi dengan argon2id atau bcrypt (cost ≥ 12). Rate limit per IP + email.
- Token wajib membawa `user_id`, `tenant_id`, `role`. Umur disarankan 12 jam (satu shift). Frontend belum punya refresh token: saat 401, pengguna login ulang.
- `PATCH /auth/me` mengubah nama/email/kata sandi diri sendiri (kata sandi ≥ 6).

### Matriks hak akses

| Endpoint | Publik | Kasir | Owner |
|---|:-:|:-:|:-:|
| `/public/*` | ✓ | ✓ | ✓ |
| `GET /orders`, `PATCH /orders/{id}/status`, `POST /orders/{id}/void`, `POST /orders/manual` | | ✓ | ✓ |
| `PATCH /menu-items/{id}/availability` | | ✓ | ✓ |
| `GET /tenant`, `GET /tables`, `GET /categories` | | ✓ | ✓ |
| `POST /uploads` kind `proof` (+ `checkoutId` valid) | ✓ | ✓ | ✓ |
| `POST /uploads` kind `logo`, `menu`, `qris` | | | ✓ |
| `PATCH /tenant/brand`, `PATCH /tenant/settings`, `PUT /tenant/qris` | | | ✓ |
| CRUD `/tables`, `/categories`, `/menu-items`, `/users` | | | ✓ |
| `GET /backup`, `POST /backup/restore`, `GET /reports/*` | | | ✓ |

Aturan akun: tidak boleh menghapus/menonaktifkan diri sendiri, dan owner aktif terakhir tidak boleh dihapus/diturunkan/dinonaktifkan (`409`). Email unik per tenant (`409 DUPLICATE`).

---

## 11. Sinkron & realtime

### Sekarang: polling (tidak perlu kerja tambahan)
Frontend memanggil ulang tiap **3 detik** (9 detik saat tab tersembunyi):
- staff: `GET /orders?from=…&limit=500` + `GET /public/tenants/{slug}/menu`
- pelanggan: `GET /public/tenants/{slug}` + `/menu` + `GET /public/orders/{id}?token=`

Frontend membandingkan data lama vs baru untuk membunyikan alarm kasir (order QRIS baru) dan toast pelanggan (status berubah). Jadi endpoint di atas harus **murah**: pakai index `orders (tenant_id, created_at desc)` dan dukung `ETag`/`If-None-Match` → `304` bila memungkinkan.

Estimasi beban: 1 outlet × (2 layar kasir + 20 HP aktif) ≈ 15 request/detik. Aman untuk satu instance kecil.

### Nanti: push (opsional)
Bila backend punya SSE/WebSocket, kirim event dengan payload persis ini:

| Event | Payload | Untuk |
|---|---|---|
| `order:placed` | `{ orderId, tableCode, total, method }` | kasir tenant |
| `order:status` | `{ orderId, status }` | kasir tenant + pelanggan pemilik `publicToken` |
| `menu:changed` | `{ menuId, available }` | storefront tenant |
| `tenant:changed` | `{}` | storefront tenant (brand/jam buka) |

Di frontend cukup ganti isi fungsi `tick()` pada efek polling di `PosDemoContext.js` dengan langganan yang memanggil `setState` + `emitLocal`. Tidak ada komponen lain yang berubah.

---

## 12. File, keamanan, operasional

**Upload (`POST /uploads`, multipart: `file`, `kind`, `checkoutId?`)** → `201 { "url": "https://…" }`
- Terima `image/jpeg`, `image/png`, `image/webp` saja; cek magic bytes, bukan hanya ekstensi. Maks 2 MB (frontend sudah mengecilkan gambar ke ≤ 720 px JPEG).
- `logo`, `menu`: bucket publik. `proof`: bucket **privat**; kembalikan signed URL berumur pendek saat order dibaca staff.
- Frontend selalu mengunggah dulu lalu menyimpan URL. Sebagai pengaman, tolak nilai `image`/`logoUrl` yang diawali `data:` di endpoint menu/brand (`422`).

**Keamanan**
- Rate limit `/public/*` per IP (mis. 60/menit) dan `POST /checkout` lebih ketat (mis. 10/menit per IP + meja).
- Jangan pernah menerima `price`, `total`, `status`, `tenantId`, `id` order dari client pada endpoint pembuatan.
- Escape/limit panjang semua string (nama menu ≤ 80, deskripsi ≤ 300, catatan ≤ 120, alasan void ≤ 200).
- `GET /tenant` dan `GET /backup` berisi data sensitif (QRIS, akun): hanya owner/staff sesuai matriks; `GET /backup` tanpa hash kata sandi.
- HTTPS wajib di produksi (kamera & clipboard di HP butuh secure context).

**Backup/restore**
- Format = skema `Backup` di OpenAPI (`kind: "pos-backup"`, `version: 1`).
- Restore: validasi penuh, jalankan dalam satu transaksi, akun tanpa `password` dipertahankan kata sandinya, jangan pernah menghapus owner yang sedang login.

**Operasional**
- Health check `GET /health` → `200 {"ok":true}` (di luar kontrak frontend).
- Backup DB harian; `order_events` jangan pernah di-`DELETE`.
- Simpan jam server dalam UTC; konversi ke zona tenant hanya untuk jam buka dan laporan per hari.

---

## 13. Pengujian

### Uji cepat dengan curl
```bash
API=http://localhost:8080/v1
curl -s $API/public/tenants/zero100-moi | jq .isOpen
curl -s $API/public/tenants/zero100-moi/menu | jq '.menu[0]'
TOKEN=$(curl -s -X POST $API/auth/login -H 'Content-Type: application/json' \
  -d '{"email":"owner@outlet.id","password":"rahasia"}' | jq -r .accessToken)
curl -s -X POST $API/public/tenants/zero100-moi/checkout -H 'Content-Type: application/json' \
  -d '{"tableCode":"VIP-04","items":[{"menuId":"m01","qty":2,"picks":{"level":"3"},"note":""}]}' | jq
curl -s "$API/orders?limit=5" -H "Authorization: Bearer $TOKEN" | jq '.items[0].status'
```

### Uji kontrak
- Validasi spesifikasi: `npx @redocly/cli lint docs/openapi.yaml` atau tempel ke https://editor.swagger.io.
- Uji respons backend terhadap spesifikasi dengan alat seperti Schemathesis/Dredd, atau validator OpenAPI di framework kamu.

### Uji wajib di server (unit test)
- Harga: varian, layanan persen/tetap, pajak, pembulatan, kode unik (contoh §7 harus menghasilkan 57.787).
- Jam buka: jadwal biasa, lewat tengah malam, `storeOpen = false`, zona waktu tenant.
- Mesin status: semua transisi sah lulus, semua yang lain `409`.
- Nomor order: 50 request paralel → 50 nomor berbeda dan berurutan.
- QRIS: output identik dengan `convertQRIS()` frontend, CRC valid.
- Otorisasi: kasir ke endpoint owner → 403; tenant A tidak bisa membaca/mengubah data tenant B.

### Skenario penerimaan (jalankan dengan frontend asli)
1. Pelanggan scan QR meja → menu & nama brand dari DB tampil.
2. Tambah item bervarian + catatan → bayar → QR tampil dengan nominal = total server.
3. "Saya Sudah Bayar" → kasir berbunyi ≤ 3 detik, banner "Pesanan baru dari {meja}".
4. Kasir terima → tracker HP jadi "Dimasak", lalu "Diantar", "Selesai".
5. Kasir tolak dengan alasan → order `CANCELLED`, muncul di audit void owner.
6. Kasir tandai menu habis → di HP tombol tambah terkunci, checkout item itu ditolak `409`.
7. Owner tutup toko → HP terkunci dengan `closedMessage`; checkout ditolak.
8. Owner ubah warna/logo/nama → setelah reload tetap tersimpan, HP ikut berubah.
9. Order tunai dari kasir → langsung "Dimasak", struk tercetak.
10. Login kasir tidak bisa membuka tab owner; token tenant A ditolak di tenant B.
11. Laporan & ekspor Excel di admin sesuai data DB.

---

## 14. Deploy

1. Deploy backend (HTTPS), atur CORS ke domain frontend.
2. Frontend: `.env.local` → `NEXT_PUBLIC_API_URL=https://api.outlet.id/v1`, `npm run build`, deploy (Vercel/Node server).
3. Buat tenant + akun owner pertama lewat seed/admin script.
4. Owner mengisi QRIS statis, menu, meja, lalu mencetak stiker QR dari tab **Meja & QR Sticker** (atur `brand.baseUrl` ke domain frontend).

Setelah stabil di produksi, file demo berikut boleh dihapus dari frontend: `src/app/api/sync/`, `generateHistory` di `src/data/mockData.js`, dan isi `demoSupabase.js` selain `writeSession` / `readSessionRaw` / `subscribeSession`. Ganti juga foto demo di `public/menu/` (berasal dari TheMealDB/TheCocktailDB, hanya untuk demo).

---

## 15. FAQ

**Harus pakai Supabase?** Tidak. `schema.sql` memakai fitur Supabase (RLS, `auth.users`, realtime) sebagai contoh. Postgres/MySQL biasa dengan otorisasi di layer service juga sah.

**Bentuk respons boleh beda?** Sebaiknya tidak. Kalau terpaksa, ubah pemetaannya di `src/lib/api.js` (path) atau `loadFromApi()` di `PosDemoContext.js` (bentuk data). Jangan ubah komponen.

**Kenapa harga dihitung dua kali (frontend & server)?** Frontend hanya untuk tampilan cepat di keranjang. Angka resmi selalu dari `POST /checkout`, dan itulah yang dibayar.

**Verifikasi pembayaran otomatis?** Belum ada di kontrak. Bila nanti ada webhook bank/PJP, cukup panggil logika yang sama dengan `PATCH /orders/{id}/status` → `PREPARING` dari server, dan kasir akan melihatnya lewat polling.

**Banyak outlet?** Satu backend melayani banyak tenant lewat `slug`. Frontend saat ini memakai satu slug (`TENANT_SLUG` di `src/data/mockData.js`); untuk multi-outlet ambil dari URL `/order/[tenantSlug]/…` atau domain.
