"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { usePosDemo } from "@/context/PosDemoContext";
import { ORDER_STATUS, TENANT_SLUG, ZONES } from "@/data/mockData";
import { formatRupiah } from "@/lib/format";
import { Plus } from "lucide-react";
import BrandMark from "@/components/ui/BrandMark";
import FoodArt from "@/components/ui/FoodArt";
import { Skeleton, Splash } from "@/components/ui/Loader";
import styles from "./Home.module.css";

const SPRING = { type: "spring", stiffness: 420, damping: 32 };

const STEPS = [
  ["Pilih kursi", "Scan stiker QR di meja, atau ketuk kursimu di denah. Lokasi terkunci supaya pelayan tidak salah antar."],
  ["Pilih menu", "Atur level pedas, es atau panas, dan tulis catatan untuk dapur."],
  ["Bayar QRIS", "Nominal terisi otomatis dan dana langsung masuk ke rekening outlet."],
  ["Tunggu di kursi", "Pantau status pesanan sampai makanan tiba di mejamu."],
];

export default function Home() {
  const { brand, tables, menu, orders, categories, hydrated } = usePosDemo();
  const [seat, setSeat] = useState("VIP-04");
  const [cat, setCat] = useState("Semua");

  const cooking = hydrated ? orders.filter((o) => o.status === ORDER_STATUS.PREPARING).length : 0;
  const open = hydrated ? menu.filter((m) => m.available).length : 0;
  const zoneOf = ZONES.find((z) => z.id === tables.find((t) => t.code === seat)?.zone);
  const orderHref = `/order/${TENANT_SLUG}/${seat}`;
  const groups = categories.filter((c) => cat === "Semua" || c === cat);

  return (
    <div className={styles.page}>
      <Splash />

      <header className={styles.nav}>
        <BrandMark size={32} sub />
        <nav aria-label="Navigasi utama">
          <a href="#menu">Menu</a>
          <a href="#cara">Cara pesan</a>
          <Link href="/login" className={styles.staffLink}>
            Staff
          </Link>
        </nav>
      </header>

      <section className={styles.hero}>
        <motion.div className={styles.copy} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={SPRING}>
          <p className={styles.status}>
            <span className={styles.dot} aria-hidden="true" />
            {hydrated ? (cooking > 0 ? `${cooking} pesanan sedang dimasak` : "Dapur siap menerima pesanan") : "Menyambung ke dapur"}
          </p>
          <h1>
            {brand.labels.headline}
            <br />
            <span>{brand.labels.subheadline}</span>
          </h1>
          <p className={styles.lead}>
            Pilih kursi atau ruanganmu, pesan lewat HP, bayar QRIS. Tidak perlu install aplikasi dan tidak perlu berdiri dari game. Rata-rata
            pesanan tiba dalam 8 menit, tanpa biaya admin.
          </p>
          <div className={styles.cta}>
            <Link href={orderHref} className="btn btn-primary">
              Pesan ke {seat}
            </Link>
            <a href="#menu" className="btn btn-ghost">
              Lihat menu
            </a>
          </div>
        </motion.div>

        <motion.figure className={styles.plan} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ ...SPRING, delay: 0.08 }}>
          <figcaption>
            <strong>Denah lounge</strong>
            <span>Ketuk {brand.labels.seat.toLowerCase()} kamu</span>
          </figcaption>
          <div className={styles.zones}>
            {ZONES.map((z) => {
              const list = tables.filter((t) => t.zone === z.id);
              return (
                <div key={z.id} className={styles.zone}>
                  <div className={styles.zoneName}>{z.label}</div>
                  <div className={styles.seats}>
                    {!hydrated
                      ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className={styles.seatSkel} />)
                      : list.map((t) => (
                          <button key={t.code} type="button" className={styles.seat} aria-pressed={seat === t.code} onClick={() => setSeat(t.code)}>
                            {t.code.replace(/^[A-Z]+-/, "")}
                            <span className={styles.seatTip}>{t.code}</span>
                          </button>
                        ))}
                  </div>
                </div>
              );
            })}
          </div>
          <div className={styles.slip}>
            <div>
              <small>{brand.labels.seat} dipilih</small>
              <strong className="mono">{seat}</strong>
              <span>{zoneOf?.label}</span>
            </div>
            <Link href={orderHref} className="btn btn-primary">
              Lanjut pilih menu
            </Link>
          </div>
        </motion.figure>
      </section>

      <section id="menu" className={styles.section}>
        <div className={styles.head}>
          <h2>Menu hari ini</h2>
          <div className={styles.tabs} role="group" aria-label="Filter kategori">
            {["Semua", ...categories].map((c) => (
              <button key={c} type="button" aria-pressed={cat === c} onClick={() => setCat(c)}>
                {c}
                {cat === c && <motion.span layoutId="homeTab" className={styles.tabLine} transition={SPRING} />}
              </button>
            ))}
          </div>
        </div>
        <p className={styles.count}>{hydrated ? `${open} dari ${menu.length} menu tersedia` : "Memuat menu"}</p>

        <ul className={styles.board}>
          {!hydrated
            ? Array.from({ length: 8 }).map((_, i) => (
                <li key={i}>
                  <Skeleton style={{ height: 230 }} />
                </li>
              ))
            : menu
                .filter((m) => groups.includes(m.category))
                .map((m) => (
                  <li key={m.id}>
                    <Link href={orderHref} className={styles.item} data-off={!m.available || undefined}>
                      <span className={styles.itemPhoto}>
                        <FoodArt item={m} />
                        {!m.available && <span className={styles.soldOut}>Stok habis</span>}
                      </span>
                      <span className={styles.itemCat}>{m.category}</span>
                      <span className={styles.itemName}>{m.name}</span>
                      <span className={styles.itemFoot}>
                        <span className="mono">{formatRupiah(m.price)}</span>
                        <span className={styles.itemAdd} aria-hidden="true">
                          <Plus size={16} strokeWidth={2.5} />
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
        </ul>
      </section>

      <section id="cara" className={styles.section}>
        <div className={styles.head}>
          <h2>Cara pesan</h2>
        </div>
        <ol className={styles.steps}>
          {STEPS.map(([title, text], i) => (
            <li key={title}>
              <span className="mono">{String(i + 1).padStart(2, "0")}</span>
              <h3>{title}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className={styles.staff}>
        <div>
          <h2>Untuk tim {brand.name}</h2>
          <p>Kasir menerima pesanan real-time dengan notifikasi suara. Owner mengatur brand, menu, meja, dan laporan keuangan.</p>
        </div>
        <div className={styles.staffBtns}>
          <Link href="/login?role=kasir" className="btn btn-ghost">
            Masuk sebagai Kasir
          </Link>
          <Link href="/login?role=owner" className="btn btn-ghost">
            Masuk sebagai Owner
          </Link>
        </div>
      </section>

      <footer className={styles.footer}>
        <span>{brand.address?.split("\n")[0]}</span>
        <span>Berjalan di browser, tanpa install di HP pelanggan maupun PC gaming.</span>
      </footer>
    </div>
  );
}
