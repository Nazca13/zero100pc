# DESIGN — Sistem Desain & Tema White-Label

Arah visual mengikuti referensi di `inspiration-asset/`: POS modern, latar abu-abu lembut, panel putih membulat, foto makanan sebagai fokus, kategori berupa tile, CTA penuh, panel pesanan di kanan pada layar lebar.

## 1. Prinsip
1. **Satu sumber warna.** Semua komponen memakai CSS variable; tidak ada hex mentah di komponen (kecuali kertas struk & bingkai QR yang wajib putih).
2. **Tema dihitung, bukan ditulis tangan.** `src/lib/brandTheme.js` menurunkan ±35 token dari 4 seed + mode + radius + font.
3. **Kontras dijaga mesin.** Warna brand sebagai teks (`--brand-ink`) otomatis digelapkan/diterangkan sampai ≥ 4.5:1 terhadap latar; teks di atas tombol utama (`--brand-on-primary`) dipilih hitam/putih yang paling kontras.
4. **Kuning (warna brand) dipakai hemat**: CTA utama, harga, badge meja, indikator aktif.
5. **Gerak menjawab aksi**, bukan dekorasi: spring 380–420 / damping 30–34, durasi mikro 180 ms, `prefers-reduced-motion` dihormati.

## 2. Token
| Grup | Token | Keterangan |
|---|---|---|
| Brand | `--brand-primary`, `--brand-primary-hover`, `--brand-primary-soft`, `--brand-primary-border`, `--brand-on-primary`, `--brand-ink` | `ink` = brand untuk teks/garis di atas latar |
| Permukaan | `--bg-canvas` (latar halaman), `--bg-surface` (kartu/panel), `--bg-elevated` (kolom, chip), `--bg-input`, `--hover-tint` | |
| Garis | `--border-subtle`, `--border-strong`, `--glass-bg` | turunan alpha dari warna teks |
| Teks | `--text-primary`, `--text-secondary`, `--text-muted` | secondary/muted dijaga ≥ 4.5:1 di atas surface |
| Status | `--status-{success,warning,danger,info}` + `-soft`, `--status-danger-text` | versi terang lebih gelap agar terbaca |
| Radius | `--radius-{sm,md,lg,xl,pill}` | preset Tegas / Lembut / Bulat |
| Huruf | `--font-choice` → `--font-ui`, `--font-mono` | Plus Jakarta Sans / Space Grotesk / Manrope + JetBrains Mono |

Seed bawaan:
| Mode | canvas | surface | text |
|---|---|---|---|
| Terang | `#F2F3F5` | `#FFFFFF` | `#16171A` |
| Gelap | `#0B0B0D` | `#141417` | `#F4F4F5` |

Brand bawaan: `#FACC15` (Cyber Yellow), radius **Bulat**, font Plus Jakarta Sans.

### Preset tema (`THEME_PRESETS` di `src/data/mockData.js`)
Arena Terang · Obsidian · Red Team · Mint Lounge · Deep Blue · Neon Ungu. Preset hanyalah kumpulan field brand (`primary`, `mode`, `palette`, `radius`, `font`).

## 3. Tipografi
| Peran | Ukuran | Berat |
|---|---|---|
| Hero beranda | clamp(2.4rem, 7vw, 4rem) | 800, tracking −0.04em |
| Judul halaman | 1.5rem | 800 |
| Judul panel | 1rem | 700 |
| Nama menu | 0.875–0.9375rem | 700 |
| Isi / deskripsi | 0.8125–0.875rem | 500 |
| Kode meja, harga, ID order | JetBrains Mono, tabular-nums | 700 |

## 4. Komponen kunci
- **Tombol**: `.btn-primary` (brand), `.btn-ghost`, `.btn-danger`, `.btn-success`, `.btn-sm`, `.btn-block`; CTA pembayaran berbentuk pil 52 px.
- **Chip/pil**: aktif = isi gelap (`--text-primary`) dengan teks terang, seperti referensi.
- **Tile kategori**: ikon + nama + jumlah menu; indikator aktif bergeser (`layoutId`).
- **Kartu menu**: foto 4:3 (fade-in saat termuat), nama, harga `--brand-ink`, tombol "Tambah/Pilih" lunak → stepper; bingkai brand saat ada di keranjang; overlay "Stok habis".
- **Panel pesanan** (≥ 1080 px): daftar item + thumbnail + stepper, ringkasan biaya, CTA pil "Bayar via QRIS • total".
- **Bar keranjang** (mobile): pil gelap melayang di bawah.
- **Tiket kasir**: badge meja besar (brand), meta, item + catatan dapur disorot amber, aksi.
- **Dropzone**: target drag & drop + klik + keyboard untuk logo, foto menu, QRIS, file tema/backup.
- **Modal**: `center` / `sheet` / `side`, Escape & klik latar menutup.
- **Struk thermal**: `.thermal-receipt[data-width=58|80]`, hanya elemen ini yang tercetak.

## 5. Gerak
| Interaksi | Perilaku |
|---|---|
| Pindah halaman | fade 220 ms (`src/app/template.js`) |
| Ganti kategori | grid re-layout halus (`layout` + `AnimatePresence popLayout`) |
| Tambah ke keranjang | bar keranjang slide-up, angka memantul |
| Foto | opacity 0 → 1 + scale 1.02 → 1 saat `onLoad` |
| Pesanan baru (kasir) | kartu masuk dari kiri, border amber berdenyut, banner flash |
| Tracker | node aktif dengan cincin radar |
| Splash | sekali per sesi, ±1,1 dtk |

## 6. Aturan white-label untuk pembeli
- Ubah via **Owner → Tampilan & Brand**; semua tersimpan otomatis & tersinkron ke semua layar.
- Logo persegi disarankan (ditampilkan di header, struk grayscale, stiker QR).
- Warna apa pun aman dipakai; panel "Pemeriksaan kontras" menunjukkan rasio.
- Simpan sebagai `.json` untuk dipakai ulang di cabang lain.

## 7. Anti-pattern (jangan)
- Hex mentah di komponen, gradasi ungu/pink, glow dekoratif, emoji di UI.
- Teks putih di atas kuning (gunakan `--brand-on-primary`).
- Selector global di CSS Module tanpa `:global(...)` (akan ter-hash dan tidak berlaku).
