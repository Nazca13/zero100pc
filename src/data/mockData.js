import { DEMO_STATIC_QRIS } from "@/lib/qrisAdapter";
import { defaultPicks, priceOf, variantLabel } from "@/lib/menuUtils";

export const TENANT_SLUG = "zero100-moi";

export const ORDER_STATUS = {
  PENDING: "PENDING_VERIFICATION",
  PREPARING: "PREPARING",
  DELIVERING: "DELIVERING",
  COMPLETED: "COMPLETED",
  CANCELLED: "CANCELLED",
};

export const ORDER_STATUS_LABEL = {
  PENDING_VERIFICATION: "Menunggu Verifikasi",
  PREPARING: "Sedang Dimasak",
  DELIVERING: "Diantar ke Meja",
  COMPLETED: "Selesai",
  CANCELLED: "Dibatalkan",
};

export const CATEGORIES = ["Makanan Berat", "Mie Pedas", "Snack", "Minuman", "Paket Begadang"];

export const ZONES = [
  { id: "reguler", label: "Reguler PC", prefix: "REG", short: "REGULER" },
  { id: "vip", label: "VIP PC", prefix: "VIP", short: "VIP ZONE" },
  { id: "couple", label: "Couple Room", prefix: "CPL", short: "COUPLE ROOM" },
  { id: "team", label: "Team Room", prefix: "TEAM", short: "TEAM ROOM" },
];

const range = (n) => Array.from({ length: n }, (_, i) => String(i + 1).padStart(2, "0"));

export const SEED_TABLES = [
  ...range(12).map((n) => ({ code: `REG-${n}`, zone: "reguler" })),
  ...range(6).map((n) => ({ code: `VIP-${n}`, zone: "vip" })),
  ...range(3).map((n) => ({ code: `CPL-${n}`, zone: "couple" })),
  ...["A", "B"].map((n) => ({ code: `TEAM-${n}`, zone: "team" })),
];

export const SEED_BRAND = {
  name: "ZERO100 PC CAFE",
  tagline: "Gaming Lounge • @zero100pc",
  address: "Jl. Veteran No. 100, Malang\nIG @zero100pc • WA 0812-0000-0100",
  logoUrl: "/logo/zero100-wordmark.png",
  primary: "#FACC15",
  mode: "light",
  palette: null,
  radius: "round",
  font: "jakarta",
  themeVersion: 4,
  labels: {
    seat: "PC",
    headline: "Pesan dari kursimu.",
    subheadline: "Kami yang antar.",
    receiptFooter: "Terima kasih. Selamat bermain!",
  },
  staticQris: DEMO_STATIC_QRIS,
};

// Ready-made looks for new tenants; each is just a set of brand fields.
export const THEME_PRESETS = [
  { id: "arena-light", name: "Arena Terang", primary: "#FACC15", mode: "light", palette: null, radius: "round", font: "jakarta" },
  { id: "obsidian", name: "Obsidian", primary: "#FACC15", mode: "dark", palette: null, radius: "sharp", font: "jakarta" },
  { id: "red-team", name: "Red Team", primary: "#E11D2E", mode: "light", palette: { light: { canvas: "#FFFFFF", surface: "#F7F5F5", text: "#160B0C" } }, radius: "sharp", font: "grotesk" },
  { id: "mint-lounge", name: "Mint Lounge", primary: "#10B981", mode: "light", palette: { light: { canvas: "#FBFDFC", surface: "#EFF5F2", text: "#0E1A15" } }, radius: "soft", font: "manrope" },
  { id: "deep-blue", name: "Deep Blue", primary: "#3B82F6", mode: "dark", palette: { dark: { canvas: "#0A0F1A", surface: "#111827", text: "#F1F5F9" } }, radius: "soft", font: "manrope" },
  { id: "violet-night", name: "Neon Ungu", primary: "#A3E635", mode: "dark", palette: { dark: { canvas: "#0F0B16", surface: "#18122A", text: "#F5F3FF" } }, radius: "round", font: "grotesk" },
];

const level = (price = 0) => ({
  id: "level",
  label: "Level Pedas",
  required: true,
  options: [1, 2, 3, 4, 5].map((n) => ({ id: String(n), label: `Level ${n}`, price: n === 5 ? price + 2000 : price })),
});
const temp = {
  id: "temp",
  label: "Suhu",
  required: true,
  options: [
    { id: "es", label: "Es", price: 0 },
    { id: "panas", label: "Panas", price: 0 },
  ],
};
const sugar = {
  id: "sugar",
  label: "Gula",
  required: true,
  options: [
    { id: "normal", label: "Normal", price: 0 },
    { id: "less", label: "Less Sugar", price: 0 },
  ],
};

export const SEED_MENU = [
  { id: "m01", name: "Mie Pedas Level 1–5", category: "Mie Pedas", price: 15000, desc: "Mie kenyal, sambal cabai rawit, pangsit goreng. Pilih level nyali kamu.", variants: [level()], image: "/menu/m01.jpg", available: true },
  { id: "m02", name: "Mie Pedas Ayam Cincang", category: "Mie Pedas", price: 19000, desc: "Mie pedas dengan topping ayam cincang bumbu kecap.", variants: [level()], image: "/menu/m02.jpg", available: true },
  { id: "m03", name: "Mie Goreng Telur Gaming", category: "Mie Pedas", price: 17000, desc: "Mie goreng wajan, telur ceplok, acar timun.", variants: [level()], image: "/menu/m03.jpg", available: true },
  { id: "m04", name: "Chicken Katsu Rice Bowl", category: "Makanan Berat", price: 28000, desc: "Ayam katsu crispy, saus teriyaki, nasi hangat, salad.", variants: [], image: "/menu/m04.jpg", available: true },
  { id: "m05", name: "Nasi Goreng Spesial", category: "Makanan Berat", price: 24000, desc: "Nasi goreng kampung, telur, ayam suwir, kerupuk.", variants: [level()], image: "/menu/m05.jpg", available: true },
  { id: "m06", name: "Beef Rendang Bowl", category: "Makanan Berat", price: 34000, desc: "Rendang sapi empuk bumbu Padang, nasi hangat, sayur singkong.", variants: [], image: "/menu/m06.jpg", available: true },
  { id: "m07", name: "Kentang Goreng Keju", category: "Snack", price: 16000, desc: "Shoestring fries dengan taburan keju dan saus sambal.", variants: [], image: "/menu/m07.jpg", available: true },
  { id: "m08", name: "Sosis Bakar Cheese", category: "Snack", price: 14000, desc: "Sosis bakar isi keju leleh, saus mayo pedas.", variants: [], image: "/menu/m08.jpg", available: true },
  { id: "m09", name: "Wonton Goreng Mentai", category: "Snack", price: 22000, desc: "Wonton ayam goreng renyah dengan saus mentai.", variants: [], image: "/menu/m09.jpg", available: true },
  { id: "m10", name: "Kopi Susu Gula Aren", category: "Minuman", price: 18000, desc: "Espresso, susu segar, gula aren asli.", variants: [temp, sugar], image: "/menu/m10.jpg", available: true },
  { id: "m11", name: "Thai Tea Susu", category: "Minuman", price: 20000, desc: "Teh Thailand pekat dengan susu kental manis dan es.", variants: [temp, sugar], image: "/menu/m11.jpg", available: true },
  { id: "m12", name: "Es Teh Lemon", category: "Minuman", price: 10000, desc: "Teh seduh dingin dengan perasan lemon segar.", variants: [sugar], image: "/menu/m12.jpg", available: true },
  { id: "m13", name: "Blue Ocean Soda", category: "Minuman", price: 20000, desc: "Soda blue citrus segar dengan irisan lemon.", variants: [], image: "/menu/m13.jpg", available: true },
  { id: "m14", name: "Paket Begadang Solo", category: "Paket Begadang", price: 35000, desc: "Mie Pedas + Kentang Goreng + Kopi Susu Gula Aren.", variants: [level()], image: "/menu/m14.jpg", available: true },
  { id: "m15", name: "Paket Begadang Duo", category: "Paket Begadang", price: 65000, desc: "2 Mie Pedas + Dimsum Mentai + 2 Es Teh Lemon.", variants: [level()], image: "/menu/m15.jpg", available: true },
  { id: "m16", name: "Paket Squad 5 Orang", category: "Paket Begadang", price: 150000, desc: "5 Mie Pedas + 2 Kentang Goreng + 5 Minuman pilihan barista.", variants: [level()], image: "/menu/m16.jpg", available: false },
];

export const SEED_USERS = [
  { id: "u-owner", name: "Dimas Pratama", email: "owner@zero100.id", password: "owner123", role: "owner", active: true },
  { id: "u-kasir1", name: "Rani", email: "kasir@zero100.id", password: "kasir123", role: "kasir", active: true },
  { id: "u-kasir2", name: "Bayu", email: "bayu@zero100.id", password: "kasir123", role: "kasir", active: true },
];

const VOID_REASONS = [
  "Pelanggan salah meja, pesanan dibatalkan",
  "Bukti transfer tidak sesuai nominal",
  "Stok bahan habis saat diproses",
  "Pelanggan membatalkan sendiri",
];

function rng(seed) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

const HOUR_WEIGHTS = { 12: 2, 13: 3, 14: 3, 15: 3, 16: 4, 17: 5, 18: 6, 19: 8, 20: 9, 21: 9, 22: 8, 23: 6, 24: 4, 25: 2 };

// 14 days of deterministic history, so the owner dashboard has real shapes to show.
export function generateHistory(now, menu, tables) {
  const r = rng(20260101);
  const kasir = SEED_USERS.filter((u) => u.role === "kasir");
  const hours = Object.keys(HOUR_WEIGHTS).map(Number);
  const totalW = hours.reduce((a, h) => a + HOUR_WEIGHTS[h], 0);
  const pickHour = () => {
    let x = r() * totalW;
    for (const h of hours) {
      x -= HOUR_WEIGHTS[h];
      if (x <= 0) return h;
    }
    return 21;
  };
  const sod = new Date(now);
  sod.setHours(0, 0, 0, 0);
  const DAY = 86400000;
  const drafts = [];
  for (let d = 13; d >= 0; d--) {
    const count = 8 + Math.floor(r() * 10);
    for (let i = 0; i < count; i++) {
      const ts = sod.getTime() - d * DAY + pickHour() * 3600000 + Math.floor(r() * 60) * 60000;
      if (ts > now - 5 * 60000) continue;
      drafts.push(ts);
    }
  }
  drafts.sort((a, b) => a - b);
  const orders = [];
  drafts.forEach((ts, idx) => {
    const lineCount = 1 + Math.floor(r() * 3);
    const items = [];
    for (let k = 0; k < lineCount; k++) {
      const m = menu[Math.floor(r() * menu.length)];
      const picks = defaultPicks(m);
      for (const g of m.variants || []) picks[g.id] = g.options[Math.floor(r() * g.options.length)].id;
      items.push({
        menuId: m.id,
        name: m.name,
        qty: 1 + Math.floor(r() * 2),
        price: priceOf(m, picks),
        variants: picks,
        variantLabel: variantLabel(m, picks),
        note: "",
      });
    }
    const table = tables[Math.floor(r() * tables.length)];
    const cash = r() < 0.22;
    const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
    const unique = cash ? 0 : 1 + Math.floor(r() * 99);
    const voided = r() < 0.06;
    const who = kasir[Math.floor(r() * kasir.length)].name;
    const iso = new Date(ts).toISOString();
    orders.push({
      id: `Z100-${String(idx + 1).padStart(4, "0")}`,
      tableCode: table.code,
      zone: table.zone,
      items,
      subtotal,
      uniqueCode: unique,
      total: subtotal + unique,
      method: cash ? "CASH" : "QRIS",
      source: cash ? "KASIR" : "CUSTOMER",
      proof: null,
      status: voided ? ORDER_STATUS.CANCELLED : ORDER_STATUS.COMPLETED,
      voidReason: voided ? VOID_REASONS[Math.floor(r() * VOID_REASONS.length)] : "",
      handledBy: who,
      createdAt: iso,
      updatedAt: new Date(ts + 12 * 60000).toISOString(),
      // Print log: accepted orders print once; a few get a reprint (shows up in the owner's reprint audit).
      prints: voided
        ? []
        : [
            { at: new Date(ts + 60000).toISOString(), by: who },
            ...(idx % 19 === 7 ? [{ at: new Date(ts + 35 * 60000).toISOString(), by: kasir[(idx + 1) % kasir.length].name }] : []),
          ],
    });
  });
  return orders.reverse();
}

// Outlet-level business rules, edited in Owner > Pengaturan.
export const SEED_SETTINGS = {
  storeOpen: true,
  closedMessage: "Dapur sedang istirahat sebentar. Coba pesan lagi beberapa menit lagi ya.",
  useSchedule: false,
  openTime: "10:00",
  closeTime: "03:00",
  prepMinutes: 8,
  minOrder: 0,
  maxQtyPerItem: 20,
  allowNotes: true,
  paymentWindowMin: 15,
  uniqueCode: true,
  uniqueMax: 99,
  requireProof: false,
  serviceType: "none",
  serviceValue: 0,
  taxPercent: 0,
  soundRepeat: true,
  defaultPaper: 58,
  autoPrint: false,
  receiptShowLogo: true,
  receiptShowAddress: true,
  orderPrefix: "Z100",
};
