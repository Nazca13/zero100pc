"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  Clock3,
  ChevronLeft,
  Coffee,
  CookingPot,
  LayoutGrid,
  Lock,
  MapPinOff,
  Minus,
  Moon,
  Plus,
  Popcorn,
  Search,
  SearchX,
  Soup,
  Utensils,
} from "lucide-react";
import { usePosDemo } from "@/context/PosDemoContext";
import { ORDER_STATUS_LABEL, TENANT_SLUG, ZONES } from "@/data/mockData";
import { cartActions, useCart } from "@/lib/cartStore";
import { lineKey } from "@/lib/menuUtils";
import { formatRupiah } from "@/lib/format";
import { isStoreOpen } from "@/lib/pricing";
import BrandMark from "@/components/ui/BrandMark";
import FoodArt from "@/components/ui/FoodArt";
import { PageLoader } from "@/components/ui/Loader";
import { useToast } from "@/components/ui/Toast";
import ItemSheet from "./ItemSheet";
import CartDrawer, { CartSummary } from "./CartDrawer";
import CartLines from "./CartLines";
import styles from "./order.module.css";

const SPRING = { type: "spring", stiffness: 420, damping: 32 };
const CAT_ICON = { "Makanan Berat": Utensils, "Mie Pedas": Soup, Snack: Popcorn, Minuman: Coffee, "Paket Begadang": Moon };

export default function Storefront({ tableCode }) {
  const { hydrated, tables, menu, categories, orders } = usePosDemo();
  if (!hydrated) return <PageLoader label="Membuka menu" />;
  const table = tables.find((t) => t.code === tableCode);
  if (!table) return <UnknownTable code={tableCode} />;
  return <Inner table={table} menu={menu} categories={categories} orders={orders} />;
}

function UnknownTable({ code }) {
  return (
    <div className={styles.center}>
      <MapPinOff size={40} strokeWidth={1.5} aria-hidden="true" />
      <h1>Lokasi &quot;{code}&quot; tidak ditemukan</h1>
      <p>QR di meja ini mungkin sudah tidak berlaku. Pilih lokasimu dari halaman utama.</p>
      <Link href="/" className="btn btn-primary">
        Pilih lokasi
      </Link>
    </div>
  );
}

function Inner({ table, menu, categories, orders }) {
  const { brand, settings } = usePosDemo();
  const open = isStoreOpen(settings);
  const code = table.code;
  const zone = ZONES.find((z) => z.id === table.zone);
  const cart = useCart(code);
  const actions = useMemo(() => cartActions(code), [code]);
  const toast = useToast();
  const [cat, setCat] = useState("Semua");
  const [query, setQuery] = useState("");
  const [sheet, setSheet] = useState({ item: null, open: false, n: 0 });
  const [cartOpen, setCartOpen] = useState(false);

  const placed = cart.orderId ? orders.find((o) => o.id === cart.orderId) : null;
  const activeOrder = placed && placed.status !== "COMPLETED" ? placed : null;
  const q = query.trim().toLowerCase();
  const list = menu.filter((m) => (cat === "Semua" || m.category === cat) && (!q || `${m.name} ${m.desc}`.toLowerCase().includes(q)));
  const counts = Object.fromEntries(categories.map((c) => [c, menu.filter((m) => m.category === c).length]));

  const plainQty = (m) => cart.lines.find((l) => l.key === lineKey(m.id, {}, ""))?.qty || 0;
  const totalQty = (m) => cart.lines.filter((l) => l.menuId === m.id).reduce((s, l) => s + l.qty, 0);

  function openSheet(item) {
    if (!item.available || !open) return;
    setSheet((s) => ({ item, open: true, n: s.n + 1 }));
  }

  function quickAdd(m) {
    if (!m.available || !open) return;
    if (m.variants?.length) return openSheet(m);
    actions.addLine({
      key: lineKey(m.id, {}, ""),
      menuId: m.id,
      name: m.name,
      price: m.price,
      qty: 1,
      picks: {},
      variantLabel: "",
      note: "",
    });
  }

  return (
    <div className={styles.app}>
      <header className={styles.header}>
        <Link href="/" className={styles.backBtn} aria-label="Kembali ke beranda">
          <ChevronLeft size={20} strokeWidth={2} />
        </Link>
        <BrandMark size={34} />
        <span className={styles.tablePill} title="Lokasi terkunci dari QR">
          <Lock size={12} strokeWidth={2.5} aria-hidden="true" />
          <span className="mono">{code}</span>
        </span>
      </header>

      <div className={styles.layout}>
        <main className={styles.main}>
          <section className={styles.hello}>
            <div>
              <p>
                {brand.labels.seat} <strong className="mono">{code}</strong> • {zone?.label}
                {open && settings.prepMinutes > 0 && <> • siap ±{settings.prepMinutes} menit</>}
              </p>
              <h1>Mau makan apa hari ini?</h1>
            </div>
            <div className={styles.search}>
              <Search size={17} strokeWidth={2} aria-hidden="true" />
              <input
                className="input"
                type="search"
                placeholder="Cari menu"
                aria-label="Cari menu"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
          </section>

          {!open && (
            <div className={styles.closed} role="status">
              <Clock3 size={18} strokeWidth={2} aria-hidden="true" />
              <span>
                <strong>Belum bisa menerima pesanan</strong>
                {settings.closedMessage}
                {settings.useSchedule && ` Jam buka ${settings.openTime}–${settings.closeTime}.`}
              </span>
            </div>
          )}

          <AnimatePresence>
            {activeOrder && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className={styles.trackWrap}
              >
                <Link href={`/order/${TENANT_SLUG}/${code}/checkout`} className={styles.trackBanner}>
                  <CookingPot size={20} strokeWidth={2} aria-hidden="true" />
                  <span>
                    <strong>Pesanan {activeOrder.id}</strong>
                    <small>{ORDER_STATUS_LABEL[activeOrder.status]}</small>
                  </span>
                  <span className={styles.trackGo}>
                    Lacak <ArrowRight size={14} strokeWidth={2.5} aria-hidden="true" />
                  </span>
                </Link>
              </motion.div>
            )}
          </AnimatePresence>

          <nav className={styles.cats} aria-label="Kategori menu">
            {["Semua", ...categories].map((c) => {
              const Icon = c === "Semua" ? LayoutGrid : CAT_ICON[c] || Utensils;
              return (
                <button key={c} type="button" className={styles.cat} aria-pressed={cat === c} onClick={() => setCat(c)}>
                  {cat === c && <motion.span layoutId="activeCategoryTab" className={styles.catOn} transition={SPRING} />}
                  <Icon size={16} strokeWidth={2} aria-hidden="true" />
                  <span className={styles.catName}>{c}</span>
                  <small>
                    {c === "Semua" ? menu.length : counts[c]}
                    <span className="sr-only"> menu</span>
                  </small>
                </button>
              );
            })}
          </nav>

          <motion.ul layout className={styles.grid}>
            <AnimatePresence mode="popLayout" initial={false}>
              {list.map((m) => {
                const plain = plainQty(m);
                const total = totalQty(m);
                const hasVariants = m.variants?.length > 0;
                return (
                  <motion.li
                    key={m.id}
                    layout
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    transition={{ type: "spring", stiffness: 380, damping: 34 }}
                  >
                    <article className={styles.card} data-selected={total > 0 || undefined} data-off={!m.available || undefined}>
                      <button
                        type="button"
                        className={styles.cardHit}
                        onClick={() => openSheet(m)}
                        disabled={!m.available}
                        aria-label={`Lihat ${m.name}`}
                      >
                        <span className={styles.photo}>
                          <FoodArt item={m} />
                          {!m.available && <span className={styles.sold}>Stok habis</span>}
                          {total > 0 && <span className={styles.inCart}>{total} di keranjang</span>}
                        </span>
                        <span className={styles.name}>{m.name}</span>
                        <span className={styles.meta}>
                          <span className={styles.price}>{formatRupiah(m.price)}</span>
                          {hasVariants && <span className={styles.metaTag}>Bisa pilih</span>}
                        </span>
                      </button>
                      {m.available &&
                        open &&
                        (plain > 0 && !hasVariants ? (
                          <span className={styles.stepper}>
                            <button
                              type="button"
                              onClick={() => actions.setQty(lineKey(m.id, {}, ""), plain - 1)}
                              aria-label={`Kurangi ${m.name}`}
                            >
                              <Minus size={15} strokeWidth={2.5} />
                            </button>
                            <motion.b key={plain} initial={{ scale: 1.4 }} animate={{ scale: 1 }} transition={SPRING}>
                              {plain}
                            </motion.b>
                            <button
                              type="button"
                              onClick={() => actions.setQty(lineKey(m.id, {}, ""), plain + 1)}
                              aria-label={`Tambah ${m.name}`}
                            >
                              <Plus size={15} strokeWidth={2.5} />
                            </button>
                          </span>
                        ) : (
                          <button type="button" className={styles.add} onClick={() => quickAdd(m)} aria-label={`Tambah ${m.name}`}>
                            <Plus size={15} strokeWidth={2.5} aria-hidden="true" /> {hasVariants ? "Pilih" : "Tambah"}
                          </button>
                        ))}
                    </article>
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </motion.ul>

          {list.length === 0 && (
            <div className="empty">
              <SearchX size={28} strokeWidth={1.5} aria-hidden="true" />
              <strong>Menu tidak ditemukan</strong>
              <span>Coba kata kunci lain atau pilih kategori Semua.</span>
            </div>
          )}
          <div className={styles.spacer} />
        </main>

        <aside className={styles.side} aria-label="Pesanan saya">
          <div className={styles.sideHead}>
            <div>
              <h2>Pesanan saya</h2>
              <small>
                Diantar ke <span className="mono">{code}</span>
              </small>
            </div>
            <span className="tag tag-muted">{cart.count} item</span>
          </div>
          <div className={styles.sideBody}>
            <CartLines cart={cart} menu={menu} actions={actions} />
          </div>
          <CartSummary tableCode={code} cart={cart} menu={menu} />
        </aside>
      </div>

      <AnimatePresence>
        {cart.count > 0 && (
          <motion.div className={styles.cartBarWrap} initial={{ y: 90 }} animate={{ y: 0 }} exit={{ y: 90 }} transition={SPRING}>
            <button type="button" className={styles.cartBar} onClick={() => setCartOpen(true)}>
              <span className={styles.cartCount}>
                <motion.b key={cart.count} initial={{ scale: 1.5 }} animate={{ scale: 1 }} transition={SPRING}>
                  {cart.count}
                </motion.b>
              </span>
              <span className={styles.cartTxt}>
                <small>Lihat pesanan</small>
                <strong className="mono">{formatRupiah(cart.subtotal)}</strong>
              </span>
              <span className={styles.cartGo}>
                Lanjut bayar <ArrowRight size={18} strokeWidth={2.5} aria-hidden="true" />
              </span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {sheet.item && (
        <ItemSheet
          key={sheet.n}
          item={menu.find((m) => m.id === sheet.item.id) || sheet.item}
          open={sheet.open}
          onClose={() => setSheet((s) => ({ ...s, open: false }))}
          onAdd={(line) => {
            actions.addLine(line);
            setSheet((s) => ({ ...s, open: false }));
            toast(`${line.qty}× ${line.name} masuk keranjang`, "success");
          }}
        />
      )}

      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} tableCode={code} cart={cart} menu={menu} actions={actions} />
    </div>
  );
}
