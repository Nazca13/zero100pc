"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, MousePointerClick } from "lucide-react";
import { usePosDemo } from "@/context/PosDemoContext";
import { ORDER_STATUS, TENANT_SLUG, ZONES } from "@/data/mockData";
import BrandMark from "@/components/ui/BrandMark";
import { Skeleton, Splash } from "@/components/ui/Loader";
import styles from "./Home.module.css";

const SPRING = { type: "spring", stiffness: 420, damping: 32 };
const LAST_SEAT_KEY = "zero100.lastSeat";

export default function Home() {
  const router = useRouter();
  const { brand, tables, orders, hydrated } = usePosDemo();
  const [seat, setSeat] = useState("");
  const label = brand.labels.seat;
  // Acronyms like "PC" stay uppercase mid-sentence.
  const lower = label === label.toUpperCase() ? label : label.toLowerCase();

  // Returning customers usually sit at the same spot; preselect it.
  /* eslint-disable react-hooks/set-state-in-effect -- reads localStorage after hydration */
  useEffect(() => {
    if (!hydrated) return;
    try {
      const last = window.localStorage.getItem(LAST_SEAT_KEY);
      if (last && tables.some((t) => t.code === last)) setSeat(last);
    } catch {
      // ignore
    }
  }, [hydrated, tables]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const cooking = hydrated ? orders.filter((o) => o.status === ORDER_STATUS.PREPARING).length : 0;
  const zoneOf = ZONES.find((z) => z.id === tables.find((t) => t.code === seat)?.zone);

  function go() {
    if (!seat) return;
    try {
      window.localStorage.setItem(LAST_SEAT_KEY, seat);
    } catch {
      // ignore
    }
    router.push(`/order/${TENANT_SLUG}/${seat}`);
  }

  const steps = [
    [`Pilih ${label}`, `Ketuk nomor ${lower} kamu di sini, atau scan stiker QR yang ada di ${lower}.`],
    ["Pilih menu & bayar", "Atur level pedas, es atau panas, tulis catatan dapur, lalu bayar QRIS sekali scan."],
    ["Main terus", `Pantau status pesanan. Makanan diantar langsung ke ${lower} kamu.`],
  ];

  return (
    <div className={styles.page}>
      <Splash />

      <header className={styles.nav}>
        <BrandMark size={32} sub />
        <Link href="/login" className={styles.staffLink}>
          Staff
        </Link>
      </header>

      <motion.section className={styles.pick} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={SPRING}>
        <p className={styles.status}>
          <span className={styles.dot} aria-hidden="true" />
          {hydrated ? (cooking > 0 ? `${cooking} pesanan sedang dimasak` : "Dapur siap menerima pesanan") : "Menyambung ke dapur"}
        </p>
        <h1>
          Kamu di {lower} <span>nomor berapa?</span>
        </h1>
        <p className={styles.lead}>Ketuk nomor yang tertempel di {lower} kamu, lalu pilih menu. Pesanan diantar langsung ke tempatmu.</p>

        <div className={styles.zones}>
          {ZONES.map((z) => {
            const list = tables.filter((t) => t.zone === z.id);
            if (hydrated && !list.length) return null;
            return (
              <section key={z.id} className={styles.zone} aria-label={z.label}>
                <h2>
                  {z.label}
                  {hydrated && <small>{list.length}</small>}
                </h2>
                <div className={styles.seats}>
                  {!hydrated
                    ? Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className={styles.seatSkel} />)
                    : list.map((t) => (
                        <button
                          key={t.code}
                          type="button"
                          className={styles.seat}
                          aria-pressed={seat === t.code}
                          aria-label={`${label} ${t.code}`}
                          onClick={() => setSeat(t.code)}
                        >
                          <strong>{t.code.replace(/^[A-Z]+-/, "")}</strong>
                          <small>{t.code.split("-")[0]}</small>
                        </button>
                      ))}
                </div>
              </section>
            );
          })}
        </div>
      </motion.section>

      <section id="cara" className={styles.section}>
        <h2 className={styles.sectionTitle}>Cara pesan</h2>
        <ol className={styles.steps}>
          {steps.map(([title, text], i) => (
            <li key={title}>
              <span className="mono">{i + 1}</span>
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

      <div className={`${styles.barWrap} no-print`}>
        <div className={styles.bar}>
          <AnimatePresence mode="wait" initial={false}>
            {seat ? (
              <motion.div key={seat} className={styles.barSeat} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.15 }}>
                <small>{label} kamu</small>
                <strong className="mono">{seat}</strong>
                <span>{zoneOf?.label}</span>
              </motion.div>
            ) : (
              <motion.div key="none" className={styles.barHint} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <MousePointerClick size={18} strokeWidth={2} aria-hidden="true" />
                Ketuk nomor {lower} kamu
              </motion.div>
            )}
          </AnimatePresence>
          <button type="button" className="btn btn-primary" disabled={!seat} onClick={go}>
            Pilih menu <ArrowRight size={16} strokeWidth={2.5} aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
