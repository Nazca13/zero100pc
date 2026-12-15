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

// Bump when SEED_MENU changes so saved demo states pick up the new menu.
export const MENU_VERSION = 2;

const MENU_TABLE = [
  ["Noodles", [
    ["Shin Ramyun", 45000],
    ["Mie Two Tier Ramen", 49000],
    ["Three Tier Ramen", 55000],
    ["Zero100 Ramen", 59000],
    ["K-My Favorite Ramen", 55000],
    ["Rabokki", 65000],
    ["Buldak Ramen", 45000],
    ["Carbonara Buldak", 45000],
    ["Sichuan Chapagetti", 49000],
    ["Chapagetti", 49000],
    ["Sichuan Chapagetti Cheese Egg", 55000],
    ["Chapagetti Cheese Egg", 55000],
    ["Samyang Ramen", 45000],
    ["Neoguri Ramen", 45000],
    ["Shin Ramyun Toowoomba", 45000],
    ["Sausage Kimchi Ramen", 59000],
    ["Shin Stir-Fried Ramen", 45000],
    ["Indomie Goreng Single + Telur", 19000],
    ["Indomie Goreng Rendang Single + Telur", 19000],
    ["Indomie Goreng Aceh Single + Telur", 19000],
    ["Indomie Kuah Soto Single + Telur", 19000],
    ["Indomie Kuah Kari Ayam Spesial Single + Telur", 19000],
    ["Indomie Kuah Ayam Single + Telur", 19000],
    ["Indomie Goreng Special Double", 29000],
    ["Indomie Goreng Rendang Double + Telur", 29000],
    ["Indomie Goreng Aceh Double + Telur", 29000],
    ["Indomie Kuah Soto Double + Telur", 29000],
    ["Indomie Kuah Kari Ayam Spesial Double + Telur", 29000],
    ["Indomie Kuah Ayam Double + Telur", 29000],
    ["Add On Egg", 10000],
  ]],
  ["Rice", [
    ["Curry Rice", 65000],
    ["Curry Rice with Fried Shrimp", 69000],
    ["Curry Rice with Fried Chicken", 69000],
    ["Chicken Mayo Rice", 49000],
    ["Spicy Chicken Mayo Rice", 55000],
    ["Spam Mayo & Teriyaki Rice", 49000],
    ["Beef Bulgogi Mayo Rice", 65000],
    ["Spicy Beef Bulgogi Rice", 65000],
    ["Cheese Kimchi Fried Rice", 55000],
    ["K-Spam Kimchi Fried Rice", 59000],
    ["Sausage Kimchi Fried Rice", 55000],
    ["Kimchi Fried Rice", 49000],
  ]],
  ["Fried Snack", [
    ["K-Cheese Tteokbokki", 55000],
    ["Chicken Cheese Tteokbokki", 59000],
    ["Gyoza Fritter", 29000],
    ["Seasoned Boneless Chicken", 39000],
    ["Popcorn Chicken", 35000],
    ["Spicy Chicken & French Fries", 45000],
    ["French Fries Cheddar Cheese", 35000],
    ["Crispy Mac & Cheese Bites", 49000],
    ["K-Odeng Soup", 45000],
    ["Fried Shrimp", 45000],
    ["Zero100 Corndog", 39000],
    ["Beef Pepperoni Pizza", 39000],
  ]],
  ["Snack", [
    ["Pepero", 29000],
    ["K-Choco Traditional Mochi (1 pcs)", 9000],
    ["K-Zec", 39000],
    ["K-Dream Cake (1 pcs)", 7000],
    ["K-Shrimp Flavored Spicy", 29000],
    ["Vegetable Cracker", 20000],
    ["Pringles Original", 20000],
    ["Pringles Sour Cream & Onion", 20000],
    ["Pringles Cheesy Cheese", 20000],
  ]],
  ["Cafe Drink", [
    ["Blue Lemon Ade", 29000],
    ["Watermelon Ade", 29000],
    ["Green Grape Ade", 29000],
    ["Pineapple Ade", 29000],
    ["Sparkling Blue Lemon Ade", 39000],
    ["Sparkling Watermelon Ade", 39000],
    ["Sparkling Green Grape Ade", 39000],
    ["Sparkling Pineapple Ade", 39000],
    ["Coca-Cola can 330 ml", 19000],
    ["Coca-Cola Zero 330 ml", 19000],
    ["Chilsung Cider", 19000],
    ["Strawberry Fanta 330 ml", 19000],
    ["Milkis Original 250 ml", 19000],
    ["Milkis Grape 250 ml", 19000],
    ["Peach Drink", 19000],
    ["Peach Drink Zero", 19000],
    ["Cantata 175 ml", 19000],
    ["Mineral Water 700 ml", 10000],
    ["Iced Americano", 25000],
    ["Iced Vanilla Latte", 39000],
    ["Iced Cafe Latte", 35000],
    ["Iced Cafe Mocha", 35000],
    ["Iced Matcha Latte", 39000],
    ["K-Iced Honey Citron Tea", 35000],
    ["Iced Strawberry Latte", 39000],
    ["Iced Milk Tea", 29000],
    ["Lemon Iced Tea", 29000],
    ["Iced Chocolate", 29000],
    ["Iced Jasmine Tea", 29000],
    ["Chocolate Strawberry Latte", 45000],
    ["Hot Americano", 25000],
    ["Hot K-Honey Citron Tea", 35000],
    ["Hot Chocolate", 35000],
    ["Hot Jasmine Tea", 29000],
    ["Add On Sugar", 5000],
    ["Add On Espresso", 8000],
  ]],
];

export const CATEGORIES = MENU_TABLE.map(([cat]) => cat);

let seq = 0;
export const SEED_MENU = MENU_TABLE.flatMap(([category, items]) =>
  items.map(([name, price]) => ({ id: `m${String(++seq).padStart(3, "0")}`, name, category, price, desc: "", variants: [], image: "", available: true }))
);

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
