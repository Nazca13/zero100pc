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
export const MENU_VERSION = 3;

const MENU_TABLE = [
  ["Noodles", [
    ["Shin Ramyun", 45000, "/menu/shin-ramyun.jpg"],
    ["Mie Two Tier Ramen", 49000, "/menu/mie-two-tier-ramen.jpg"],
    ["Three Tier Ramen", 55000, "/menu/three-tier-ramen.jpg"],
    ["Zero100 Ramen", 59000, "/menu/zero100-ramen.jpg"],
    ["K-My Favorite Ramen", 55000, "/menu/k-my-favorite-ramen.jpg"],
    ["Rabokki", 65000, "/menu/rabokki.jpg"],
    ["Buldak Ramen", 45000, "/menu/buldak-ramen.jpg"],
    ["Carbonara Buldak", 45000, "/menu/carbonara-buldak.jpg"],
    ["Sichuan Chapagetti", 49000, "/menu/sichuan-chapagetti.jpg"],
    ["Chapagetti", 49000, "/menu/chapagetti.jpg"],
    ["Sichuan Chapagetti Cheese Egg", 55000, "/menu/sichuan-chapagetti-cheese-egg.jpg"],
    ["Chapagetti Cheese Egg", 55000, "/menu/chapagetti-cheese-egg.jpg"],
    ["Samyang Ramen", 45000, "/menu/samyang-ramen.jpg"],
    ["Neoguri Ramen", 45000, "/menu/neoguri-ramen.jpg"],
    ["Shin Ramyun Toowoomba", 45000, "/menu/shin-ramyun-toowoomba.jpg"],
    ["Sausage Kimchi Ramen", 59000, "/menu/sausage-kimchi-ramen.jpg"],
    ["Shin Stir-Fried Ramen", 45000, "/menu/shin-stir-fried-ramen.jpg"],
    ["Indomie Goreng Single + Telur", 19000, "/menu/indomie-goreng.jpg"],
    ["Indomie Goreng Rendang Single + Telur", 19000, "/menu/indomie-goreng.jpg"],
    ["Indomie Goreng Aceh Single + Telur", 19000, "/menu/indomie-goreng.jpg"],
    ["Indomie Kuah Soto Single + Telur", 19000, "/menu/indomie-kuah.jpg"],
    ["Indomie Kuah Kari Ayam Spesial Single + Telur", 19000, "/menu/indomie-kuah.jpg"],
    ["Indomie Kuah Ayam Single + Telur", 19000, "/menu/indomie-kuah.jpg"],
    ["Indomie Goreng Special Double", 29000, "/menu/indomie-goreng.jpg"],
    ["Indomie Goreng Rendang Double + Telur", 29000, "/menu/indomie-goreng.jpg"],
    ["Indomie Goreng Aceh Double + Telur", 29000, "/menu/indomie-goreng.jpg"],
    ["Indomie Kuah Soto Double + Telur", 29000, "/menu/indomie-kuah.jpg"],
    ["Indomie Kuah Kari Ayam Spesial Double + Telur", 29000, "/menu/indomie-kuah.jpg"],
    ["Indomie Kuah Ayam Double + Telur", 29000, "/menu/indomie-kuah.jpg"],
    ["Add On Egg", 10000, "/menu/add-on-egg.jpg"],
  ]],
  ["Rice", [
    ["Curry Rice", 65000, "/menu/curry-rice.jpg"],
    ["Curry Rice with Fried Shrimp", 69000, "/menu/curry-rice-with-fried-shrimp.jpg"],
    ["Curry Rice with Fried Chicken", 69000, "/menu/curry-rice-with-fried-chicken.jpg"],
    ["Chicken Mayo Rice", 49000, "/menu/chicken-mayo-rice.jpg"],
    ["Spicy Chicken Mayo Rice", 55000, "/menu/spicy-chicken-mayo-rice.jpg"],
    ["Spam Mayo & Teriyaki Rice", 49000, "/menu/spam-mayo-teriyaki-rice.jpg"],
    ["Beef Bulgogi Mayo Rice", 65000, "/menu/beef-bulgogi-mayo-rice.jpg"],
    ["Spicy Beef Bulgogi Rice", 65000, "/menu/spicy-beef-bulgogi-rice.jpg"],
    ["Cheese Kimchi Fried Rice", 55000, "/menu/cheese-kimchi-fried-rice.jpg"],
    ["K-Spam Kimchi Fried Rice", 59000, "/menu/k-spam-kimchi-fried-rice.jpg"],
    ["Sausage Kimchi Fried Rice", 55000, "/menu/sausage-kimchi-fried-rice.jpg"],
    ["Kimchi Fried Rice", 49000, "/menu/kimchi-fried-rice.jpg"],
  ]],
  ["Fried Snack", [
    ["K-Cheese Tteokbokki", 55000, "/menu/k-cheese-tteokbokki.jpg"],
    ["Chicken Cheese Tteokbokki", 59000, "/menu/chicken-cheese-tteokbokki.jpg"],
    ["Gyoza Fritter", 29000, "/menu/gyoza-fritter.jpg"],
    ["Seasoned Boneless Chicken", 39000, "/menu/seasoned-boneless-chicken.jpg"],
    ["Popcorn Chicken", 35000, "/menu/popcorn-chicken.jpg"],
    ["Spicy Chicken & French Fries", 45000],
    ["French Fries Cheddar Cheese", 35000, "/menu/french-fries-cheddar-cheese.jpg"],
    ["Crispy Mac & Cheese Bites", 49000, "/menu/crispy-mac-cheese-bites.jpg"],
    ["K-Odeng Soup", 45000, "/menu/k-odeng-soup.jpg"],
    ["Fried Shrimp", 45000, "/menu/fried-shrimp.jpg"],
    ["Zero100 Corndog", 39000, "/menu/zero100-corndog.jpg"],
    ["Beef Pepperoni Pizza", 39000, "/menu/beef-pepperoni-pizza.jpg"],
  ]],
  ["Snack", [
    ["Pepero", 29000, "/menu/pepero.jpg"],
    ["K-Choco Traditional Mochi (1 pcs)", 9000, "/menu/k-choco-traditional-mochi-1-pcs.jpg"],
    ["K-Zec", 39000, "/menu/k-zec.jpg"],
    ["K-Dream Cake (1 pcs)", 7000, "/menu/k-dream-cake-1-pcs.jpg"],
    ["K-Shrimp Flavored Spicy", 29000],
    ["Vegetable Cracker", 20000],
    ["Pringles Original", 20000, "/menu/pringles-original.jpg"],
    ["Pringles Sour Cream & Onion", 20000, "/menu/pringles-sour-cream-onion.jpg"],
    ["Pringles Cheesy Cheese", 20000, "/menu/pringles-cheesy-cheese.jpg"],
  ]],
  ["Cafe Drink", [
    ["Blue Lemon Ade", 29000, "/menu/blue-lemon-ade.jpg"],
    ["Watermelon Ade", 29000, "/menu/watermelon-ade.jpg"],
    ["Green Grape Ade", 29000, "/menu/green-grape-ade.jpg"],
    ["Pineapple Ade", 29000, "/menu/pineapple-ade.jpg"],
    ["Sparkling Blue Lemon Ade", 39000, "/menu/sparkling-blue-lemon-ade.jpg"],
    ["Sparkling Watermelon Ade", 39000, "/menu/sparkling-watermelon-ade.jpg"],
    ["Sparkling Green Grape Ade", 39000, "/menu/sparkling-green-grape-ade.jpg"],
    ["Sparkling Pineapple Ade", 39000, "/menu/sparkling-pineapple-ade.jpg"],
    ["Coca-Cola can 330 ml", 19000, "/menu/coca-cola-can-330-ml.jpg"],
    ["Coca-Cola Zero 330 ml", 19000, "/menu/coca-cola-zero-330-ml.jpg"],
    ["Chilsung Cider", 19000, "/menu/chilsung-cider.jpg"],
    ["Strawberry Fanta 330 ml", 19000, "/menu/strawberry-fanta-330-ml.jpg"],
    ["Milkis Original 250 ml", 19000],
    ["Milkis Grape 250 ml", 19000],
    ["Peach Drink", 19000, "/menu/peach-drink.jpg"],
    ["Peach Drink Zero", 19000, "/menu/peach-drink.jpg"],
    ["Cantata 175 ml", 19000],
    ["Mineral Water 700 ml", 10000, "/menu/mineral-water-700-ml.jpg"],
    ["Iced Americano", 25000, "/menu/iced-americano.jpg"],
    ["Iced Vanilla Latte", 39000, "/menu/iced-vanilla-latte.jpg"],
    ["Iced Cafe Latte", 35000, "/menu/iced-cafe-latte.jpg"],
    ["Iced Cafe Mocha", 35000, "/menu/iced-cafe-mocha.jpg"],
    ["Iced Matcha Latte", 39000, "/menu/iced-matcha-latte.jpg"],
    ["K-Iced Honey Citron Tea", 35000, "/menu/k-iced-honey-citron-tea.jpg"],
    ["Iced Strawberry Latte", 39000, "/menu/iced-strawberry-latte.jpg"],
    ["Iced Milk Tea", 29000, "/menu/iced-milk-tea.jpg"],
    ["Lemon Iced Tea", 29000, "/menu/lemon-iced-tea.jpg"],
    ["Iced Chocolate", 29000, "/menu/iced-chocolate.jpg"],
    ["Iced Jasmine Tea", 29000, "/menu/iced-jasmine-tea.jpg"],
    ["Chocolate Strawberry Latte", 45000, "/menu/chocolate-strawberry-latte.jpg"],
    ["Hot Americano", 25000, "/menu/hot-americano.jpg"],
    ["Hot K-Honey Citron Tea", 35000, "/menu/hot-k-honey-citron-tea.jpg"],
    ["Hot Chocolate", 35000, "/menu/hot-chocolate.jpg"],
    ["Hot Jasmine Tea", 29000, "/menu/hot-jasmine-tea.jpg"],
    ["Add On Sugar", 5000, "/menu/add-on-sugar.jpg"],
    ["Add On Espresso", 8000, "/menu/add-on-espresso.jpg"],
  ]],
];

export const CATEGORIES = MENU_TABLE.map(([cat]) => cat);

let seq = 0;
export const SEED_MENU = MENU_TABLE.flatMap(([category, items]) =>
  items.map(([name, price, image = ""]) => ({ id: `m${String(++seq).padStart(3, "0")}`, name, category, price, desc: "", variants: [], image, available: true }))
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
