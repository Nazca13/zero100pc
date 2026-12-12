"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ChefHat, LayoutDashboard, LogOut, Palette, QrCode, Settings2, UtensilsCrossed, Users, Wallet } from "lucide-react";
import RoleGate from "@/components/ui/RoleGate";
import BrandMark from "@/components/ui/BrandMark";
import { PageLoader } from "@/components/ui/Loader";
import { usePosDemo } from "@/context/PosDemoContext";
import { ORDER_STATUS } from "@/data/mockData";
import { signOut } from "@/lib/auth";
import Overview from "./Overview";
import Appearance from "./Appearance";
import Payment from "./Payment";
import TablesQR from "./TablesQR";
import MenuManager from "./MenuManager";
import Accounts from "./Accounts";
import Settings from "./Settings";
import styles from "./admin.module.css";

const TABS = [
  { id: "overview", label: "Ringkasan & Laporan", icon: LayoutDashboard },
  { id: "brand", label: "Tampilan & Brand", icon: Palette },
  { id: "payment", label: "Pembayaran QRIS", icon: Wallet },
  { id: "tables", label: "Meja & QR Sticker", icon: QrCode },
  { id: "menu", label: "Manajemen Menu", icon: UtensilsCrossed },
  { id: "accounts", label: "Akun & Akses", icon: Users },
  { id: "settings", label: "Pengaturan", icon: Settings2 },
];

export default function AdminApp() {
  return <RoleGate allow={["owner"]}>{(user) => <Shell user={user} />}</RoleGate>;
}

function Shell({ user }) {
  const { hydrated, orders, syncStatus } = usePosDemo();
  const [tab, setTab] = useState("overview");
  const pending = orders.filter((o) => o.status === ORDER_STATUS.PENDING).length;
  const active = TABS.find((t) => t.id === tab);

  return (
    <div className={styles.shell}>
      <aside className={`${styles.rail} no-print`}>
        <div className={styles.railBrand}>
          <BrandMark size={36} sub />
        </div>
        <nav className={styles.nav} aria-label="Menu Owner">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              className={styles.navItem}
              aria-current={tab === t.id ? "page" : undefined}
              onClick={() => setTab(t.id)}
            >
              {tab === t.id && (
                <motion.span layoutId="adminTab" className={styles.navOn} transition={{ type: "spring", stiffness: 420, damping: 32 }} />
              )}
              <t.icon size={18} strokeWidth={1.75} aria-hidden="true" />
              <span>{t.label}</span>
            </button>
          ))}
        </nav>
        <div className={styles.railFoot}>
          <Link href="/kasir" className={styles.kasirLink}>
            <ChefHat size={16} strokeWidth={2} aria-hidden="true" /> Buka Kasir
            {pending > 0 && <span className="tag tag-warning">{pending}</span>}
          </Link>
          <div className={styles.me}>
            <span className={styles.avatar}>{user.name.slice(0, 1)}</span>
            <span>
              <strong>{user.name}</strong>
              <small>Owner • {syncStatus === "live" ? "sync aktif" : "offline"}</small>
            </span>
            <Link href="/login" onClick={() => signOut()} className={styles.logout} aria-label="Keluar" title="Keluar">
              <LogOut size={16} />
            </Link>
          </div>
        </div>
      </aside>

      <main className={styles.main}>
        <header className={`${styles.head} no-print`}>
          <h1>{active.label}</h1>
        </header>
        {!hydrated ? (
          <PageLoader label="Memuat data outlet…" />
        ) : (
          <motion.div
            key={tab}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          >
            {tab === "overview" && <Overview user={user} />}
            {tab === "brand" && <Appearance />}
            {tab === "payment" && <Payment />}
            {tab === "tables" && <TablesQR />}
            {tab === "menu" && <MenuManager />}
            {tab === "accounts" && <Accounts currentUser={user} />}
            {tab === "settings" && <Settings currentUser={user} />}
          </motion.div>
        )}
      </main>
    </div>
  );
}
