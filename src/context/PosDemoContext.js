"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { applyBrandTheme } from "@/lib/brandTheme";
import { computeTotals } from "@/lib/pricing";
import { seedShifts } from "@/lib/shift";
import { api, diffOrderEvents, isApiMode, toCartInput, uploadIfDataUrl } from "@/lib/api";
import { readSessionRaw } from "@/lib/demoSupabase";
import {
  CATEGORIES,
  MENU_VERSION,
  ORDER_STATUS,
  SEED_BRAND,
  SEED_MENU,
  SEED_TABLES,
  SEED_SETTINGS,
  SEED_USERS,
  TENANT_SLUG,
  generateHistory,
} from "@/data/mockData";

export const STORAGE_KEY = "zero100.pos.demo.v2";
const CHANNEL_NAME = "zero100-pos-demo";

const PosContext = createContext(null);

function baseState() {
  return {
    rev: 0,
    menuVersion: MENU_VERSION,
    orderSeq: 0,
    brand: SEED_BRAND,
    tables: SEED_TABLES,
    categories: CATEGORIES,
    menu: SEED_MENU,
    users: SEED_USERS,
    settings: SEED_SETTINGS,
    orders: [],
    shifts: [],
  };
}

function orderIdFromSeq(seq, prefix = "Z100") {
  return `${prefix || "Z100"}-${String(seq).padStart(4, "0")}`;
}

// History is built on the client at first load so timestamps are relative to "now".
function seeded(now) {
  const state = { ...baseState(), rev: now };
  const orders = generateHistory(now, state.menu, state.tables);
  return { ...state, orders, orderSeq: orders.length, shifts: seedShifts(orders, now) };
}

function readStored() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeStored(state) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // storage full / blocked: demo keeps working in memory
  }
}

// ---- API mode (NEXT_PUBLIC_API_URL set): the server is the source of truth ----
const TRACK_KEY = "pos.track.v1"; // customer order id -> public tracker token
const POLL_MS = 3000;

function readTrack() {
  try {
    return JSON.parse(window.localStorage.getItem(TRACK_KEY) || "{}");
  } catch {
    return {};
  }
}
function writeTrack(map) {
  try {
    window.localStorage.setItem(TRACK_KEY, JSON.stringify(map));
  } catch {
    // ignore
  }
}

const hasStaffToken = () => Boolean(readSessionRaw());
const catNames = (list) => (list || []).map((c) => (typeof c === "string" ? c : c.name));
async function trackedOrders() {
  const track = readTrack();
  const res = await Promise.all(Object.entries(track).map(([id, t]) => api.publicOrder(id, t).catch(() => null)));
  return res.filter(Boolean);
}

// Full snapshot in the same shape as the demo state, so no screen needs to know which mode is on.
async function loadFromApi() {
  const empty = { ...baseState(), menu: [], tables: [], users: [], categories: [], orders: [], rev: Date.now() };
  if (hasStaffToken()) {
    const from = new Date(Date.now() - 14 * 86400000).toISOString().slice(0, 10);
    const [tenant, tables, categories, menu, orders, users, shifts] = await Promise.all([
      api.tenant(),
      api.tables(),
      api.categories(),
      api.publicMenu(TENANT_SLUG),
      api.orders({ from, limit: 500 }),
      api.users().catch(() => []), // kasir gets 403 here; only owners manage accounts
      api.shifts({ from }).catch(() => []),
    ]);
    return {
      ...empty,
      brand: { ...SEED_BRAND, ...tenant.brand, staticQris: tenant.staticQris ?? tenant.brand?.staticQris ?? "" },
      settings: { ...SEED_SETTINGS, ...tenant.settings },
      tables,
      categories: catNames(categories),
      menu: menu.menu,
      orders: orders.items,
      users,
      shifts,
    };
  }
  const [tenant, tables, menu, orders] = await Promise.all([
    api.publicTenant(TENANT_SLUG),
    api.publicTables(TENANT_SLUG),
    api.publicMenu(TENANT_SLUG),
    trackedOrders(),
  ]);
  return {
    ...empty,
    brand: { ...SEED_BRAND, ...tenant.brand },
    // isOpen is decided by the server; the client schedule check then has nothing to override.
    settings: { ...SEED_SETTINGS, ...tenant.settings, storeOpen: tenant.isOpen !== false, useSchedule: false },
    tables,
    categories: catNames(menu.categories),
    menu: menu.menu,
    orders,
  };
}

// Cross-device relay (demo): POST snapshots/events, poll for changes from other devices.
const SYNC_URL = "/api/sync";
function relay(body) {
  fetch(SYNC_URL, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), keepalive: false }).catch(() => {});
}

export function PosDemoProvider({ children }) {
  const [state, setState] = useState(baseState);
  const [hydrated, setHydrated] = useState(false);
  const [syncStatus, setSyncStatus] = useState("connecting");
  const stateRef = useRef(state);
  const channelRef = useRef(null);
  const listenersRef = useRef(new Set());
  const tabIdRef = useRef("");

  // Events can arrive twice (BroadcastChannel + relay); each carries a uid so listeners fire once.
  const seenRef = useRef(new Set());
  const emitLocal = useCallback((event) => {
    if (event.uid) {
      if (seenRef.current.has(event.uid)) return;
      seenRef.current.add(event.uid);
      if (seenRef.current.size > 300) seenRef.current = new Set([...seenRef.current].slice(-150));
    }
    listenersRef.current.forEach((fn) => fn(event));
  }, []);

  // Hydrate from localStorage (or seed), then open the cross-tab channel.
  /* eslint-disable react-hooks/set-state-in-effect -- one-time sync from an external store (localStorage) */
  useEffect(() => {
    tabIdRef.current = Math.random().toString(36).slice(2, 10);
    if (isApiMode) {
      let alive = true;
      loadFromApi()
        .then((initial) => {
          if (!alive) return;
          stateRef.current = initial;
          setState(initial);
          setSyncStatus("live");
        })
        .catch((err) => {
          setSyncStatus("offline");
          emitLocal({ name: "api:error", message: err.message });
        })
        .finally(() => alive && setHydrated(true));
      return () => {
        alive = false;
      };
    }
    let initial = readStored();
    if (!initial) {
      initial = seeded(Date.now());
      writeStored(initial);
    }
    // Older saves predate newer brand fields; fill them from defaults.
    initial = { ...initial, settings: { ...SEED_SETTINGS, ...initial.settings }, brand: { ...SEED_BRAND, ...initial.brand, labels: { ...SEED_BRAND.labels, ...initial.brand?.labels } } };
    // Saves from before print logging: accepted orders were printed once when the kasir took them.
    if (initial.orders.some((o) => !o.prints)) {
      initial.orders = initial.orders.map((o) => {
        if (o.prints) return o;
        const printed = o.status !== ORDER_STATUS.PENDING && o.status !== ORDER_STATUS.CANCELLED;
        return { ...o, prints: printed ? [{ at: new Date(new Date(o.createdAt).getTime() + 60000).toISOString(), by: o.handledBy || "-" }] : [] };
      });
    }
    initial.shifts = initial.shifts || seedShifts(initial.orders);
    if (initial.brand.themeVersion !== SEED_BRAND.themeVersion) {
      // New default look ships: adopt it once, keep the tenant's name, logo and color (empty logo gets the default).
      const { mode, palette, radius, font, themeVersion } = SEED_BRAND;
      initial.brand = { ...initial.brand, mode, palette, radius, font, themeVersion, logoUrl: initial.brand.logoUrl || SEED_BRAND.logoUrl };
      if (initial.brand.labels.seat === "Kursi") initial.brand.labels = { ...initial.brand.labels, seat: SEED_BRAND.labels.seat };
      initial.menu = initial.menu.map((m) => {
        const seed = SEED_MENU.find((x) => x.id === m.id);
        return seed && !m.image ? { ...m, image: seed.image, name: seed.name, desc: seed.desc } : m;
      });
    }
    if (initial.menuVersion !== MENU_VERSION) {
      // New outlet menu ships: swap menu + categories and rebuild the sample history on it; keep brand, settings, staff, tables.
      const fresh = seeded(Date.now());
      const { menuVersion, menu, categories, orders, orderSeq, shifts } = fresh;
      initial = { ...initial, menuVersion, menu, categories, orders, orderSeq, shifts, rev: Math.max(initial.rev || 0, fresh.rev) };
      writeStored(initial);
    }
    stateRef.current = initial;
    setState(initial);
    setHydrated(true);

    if (typeof BroadcastChannel === "undefined") {
      setSyncStatus("offline");
      return;
    }
    const channel = new BroadcastChannel(CHANNEL_NAME);
    channelRef.current = channel;
    setSyncStatus("live");
    channel.onmessage = (msg) => {
      const data = msg.data;
      if (!data || data.from === tabIdRef.current) return;
      if (data.type === "STATE" && data.state.rev >= stateRef.current.rev) {
        stateRef.current = data.state;
        setState(data.state);
      } else if (data.type === "EVENT") {
        emitLocal(data.event);
      }
    };
    return () => {
      channel.close();
      channelRef.current = null;
    };
  }, [emitLocal]);
  /* eslint-enable react-hooks/set-state-in-effect */

  // Poll the relay so devices on other browsers (e.g. a customer's phone) receive updates.
  useEffect(() => {
    if (!hydrated || !isApiMode) return;
    let stopped = false;
    let timer;
    let staff = hasStaffToken();
    // shortcut: polling every 3s; swap for SSE/WebSocket (see docs/BACKEND_GUIDELINE.md §11) when the backend has it.
    async function tick() {
      try {
        const nowStaff = hasStaffToken();
        let next;
        if (nowStaff !== staff) {
          staff = nowStaff; // logged in/out: reload the right slice of data
          next = await loadFromApi();
        } else if (staff) {
          const from = new Date(Date.now() - 14 * 86400000).toISOString().slice(0, 10);
          const [orders, menu] = await Promise.all([api.orders({ from, limit: 500 }), api.publicMenu(TENANT_SLUG)]);
          next = { ...stateRef.current, orders: orders.items, menu: menu.menu, categories: catNames(menu.categories) };
        } else {
          const [tenant, menu, orders] = await Promise.all([api.publicTenant(TENANT_SLUG), api.publicMenu(TENANT_SLUG), trackedOrders()]);
          const cur = stateRef.current;
          next = {
            ...cur,
            brand: { ...cur.brand, ...tenant.brand },
            settings: { ...cur.settings, ...tenant.settings, storeOpen: tenant.isOpen !== false, useSchedule: false },
            menu: menu.menu,
            categories: catNames(menu.categories),
            orders,
          };
        }
        if (stopped) return;
        const events = diffOrderEvents(stateRef.current.orders, next.orders);
        next.rev = Date.now();
        stateRef.current = next;
        setState(next);
        events.forEach(emitLocal);
        setSyncStatus("live");
      } catch {
        setSyncStatus("offline");
      }
      if (!stopped) timer = setTimeout(tick, document.hidden ? POLL_MS * 3 : POLL_MS);
    }
    timer = setTimeout(tick, POLL_MS);
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [hydrated, emitLocal]);

  useEffect(() => {
    if (!hydrated || isApiMode) return;
    let evSeq = -1;
    let stopped = false;
    let timer;
    async function tick() {
      try {
        const res = await fetch(`${SYNC_URL}?rev=${stateRef.current.rev}&ev=${Math.max(evSeq, 0)}`, { cache: "no-store" });
        const data = await res.json();
        if (data.state && data.state.rev > stateRef.current.rev) {
          stateRef.current = data.state;
          setState(data.state);
          writeStored(data.state);
        } else if (data.rev < stateRef.current.rev) {
          relay({ from: tabIdRef.current, state: stateRef.current });
        }
        // First poll only records the cursor, so old events are not replayed.
        if (evSeq >= 0) for (const e of data.events) if (e.from !== tabIdRef.current) emitLocal(e.event);
        evSeq = data.evSeq;
        setSyncStatus("live");
      } catch {
        setSyncStatus(typeof BroadcastChannel === "undefined" ? "offline" : "live");
      }
      if (!stopped) timer = setTimeout(tick, document.hidden ? 4000 : 1500);
    }
    tick();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [hydrated, emitLocal]);

  // White-label theme follows the brand color live.
  useEffect(() => {
    if (!hydrated) return;
    applyBrandTheme(state.brand);
    if (state.brand.mode !== "auto") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => applyBrandTheme(state.brand);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [hydrated, state.brand]);

  // Persist + broadcast are coalesced so rapid edits (typing a brand name, dragging a color picker)
  // stay smooth; commits that carry an event (new order, status change) flush immediately.
  const flushTimer = useRef(null);
  const flush = useCallback(() => {
    clearTimeout(flushTimer.current);
    flushTimer.current = null;
    const cur = stateRef.current;
    if (isApiMode) return;
    writeStored(cur);
    channelRef.current?.postMessage({ type: "STATE", from: tabIdRef.current, state: cur });
    relay({ from: tabIdRef.current, state: cur });
  }, []);

  useEffect(() => {
    const onHide = () => flushTimer.current && flush();
    window.addEventListener("pagehide", onHide);
    return () => window.removeEventListener("pagehide", onHide);
  }, [flush]);

  const commit = useCallback(
    (updater, rawEvent) => {
      const event = rawEvent && { ...rawEvent, uid: `${tabIdRef.current}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}` };
      const prev = stateRef.current;
      const next = updater(prev);
      if (next === prev) return;
      next.rev = Math.max(prev.rev + 1, Date.now());
      stateRef.current = next;
      setState(next);
      if (event) {
        flush();
        if (!isApiMode) {
          channelRef.current?.postMessage({ type: "EVENT", from: tabIdRef.current, event });
          relay({ from: tabIdRef.current, event });
        }
        emitLocal(event);
      } else if (!flushTimer.current) {
        flushTimer.current = setTimeout(flush, 120);
      }
    },
    [emitLocal, flush]
  );

  // API mode: the optimistic local change is already on screen; send it to the server and,
  // if the server refuses, show its message and reload the server's truth.
  const remote = useCallback(
    (call) => {
      if (!isApiMode) return Promise.resolve(null);
      return call().catch(async (err) => {
        emitLocal({ name: "api:error", message: err.message, code: err.code });
        try {
          const fresh = await loadFromApi();
          stateRef.current = fresh;
          setState(fresh);
        } catch {
          // keep local state; the poller retries
        }
        throw err;
      });
    },
    [emitLocal]
  );
  const fire = useCallback((call) => remote(call).catch(() => {}), [remote]);
  const debounceRef = useRef({});
  const debounced = useCallback(
    (key, call) => {
      if (!isApiMode) return;
      clearTimeout(debounceRef.current[key]);
      debounceRef.current[key] = setTimeout(() => fire(call), 500);
    },
    [fire]
  );

  // Sends the whole current brand (coalesced), uploading a freshly dropped logo first.
  const saveBrand = useCallback(async () => {
    const { staticQris: _qris, ...brand } = stateRef.current.brand; // QRIS has its own endpoint
    const logoUrl = await uploadIfDataUrl(brand.logoUrl, "logo");
    if (logoUrl !== brand.logoUrl) commit((s) => ({ ...s, brand: { ...s.brand, logoUrl } }));
    return api.updateBrand({ ...brand, logoUrl });
  }, [commit]);

  const actions = useMemo(
    () => ({
      onEvent(fn) {
        listenersRef.current.add(fn);
        return () => listenersRef.current.delete(fn);
      },

      updateBrand(patch) {
        commit((s) => ({ ...s, brand: { ...s.brand, ...patch } }));
        if ("staticQris" in patch) fire(() => api.saveQris(patch.staticQris));
        if (Object.keys(patch).some((k) => k !== "staticQris")) debounced("brand", saveBrand);
      },
      updateSettings(patch) {
        commit((s) => ({ ...s, settings: { ...s.settings, ...patch } }));
        debounced("settings", () => api.updateSettings(stateRef.current.settings));
      },
      restoreBackup(data) {
        commit(() => ({ ...baseState(), ...data, settings: { ...SEED_SETTINGS, ...data.settings }, brand: { ...SEED_BRAND, ...data.brand } }));
        fire(() => api.restoreBackup(data));
      },
      updateLabels(patch) {
        commit((s) => ({ ...s, brand: { ...s.brand, labels: { ...s.brand.labels, ...patch } } }));
        debounced("brand", saveBrand);
      },

      addTable(code, zone) {
        const clean = code.trim().toUpperCase().replace(/\s+/g, "-");
        if (!clean) return false;
        if (stateRef.current.tables.some((t) => t.code === clean)) return false;
        commit((s) => ({ ...s, tables: [...s.tables, { code: clean, zone }] }));
        fire(() => api.addTable({ code: clean, zone }));
        return true;
      },
      removeTable(code) {
        commit((s) => ({ ...s, tables: s.tables.filter((t) => t.code !== code) }));
        fire(() => api.removeTable(code));
      },

      addCategory(name) {
        const clean = name.trim();
        if (!clean || stateRef.current.categories.includes(clean)) return false;
        commit((s) => ({ ...s, categories: [...s.categories, clean] }));
        fire(() => api.addCategory(clean));
        return true;
      },
      moveCategory(from, to) {
        commit((s) => {
          const list = [...s.categories];
          const [it] = list.splice(from, 1);
          list.splice(to, 0, it);
          return { ...s, categories: list };
        });
        fire(() => api.reorderCategories(stateRef.current.categories));
      },
      removeCategory(name) {
        if (stateRef.current.menu.some((m) => m.category === name)) return false;
        commit((s) => ({ ...s, categories: s.categories.filter((c) => c !== name) }));
        fire(() => api.removeCategory(name));
        return true;
      },

      upsertMenuItem(item) {
        const isNew = !stateRef.current.menu.some((m) => m.id === item.id);
        fire(async () => {
          const image = await uploadIfDataUrl(item.image, "menu");
          const body = { ...item, image };
          const saved = isNew ? await api.createMenuItem(body) : await api.updateMenuItem(item.id, body);
          // server owns ids/URLs: swap the optimistic row for the saved one
          if (saved) commit((s) => ({ ...s, menu: s.menu.map((m) => (m.id === item.id ? saved : m)) }));
        });
        commit((s) => {
          const exists = s.menu.some((m) => m.id === item.id);
          const menu = exists ? s.menu.map((m) => (m.id === item.id ? { ...m, ...item } : m)) : [...s.menu, item];
          return { ...s, menu };
        });
      },
      deleteMenuItem(id) {
        commit((s) => ({ ...s, menu: s.menu.filter((m) => m.id !== id) }));
        fire(() => api.deleteMenuItem(id));
      },
      toggleStock(id) {
        const next = !stateRef.current.menu.find((m) => m.id === id)?.available;
        commit((s) => ({ ...s, menu: s.menu.map((m) => (m.id === id ? { ...m, available: next } : m)) }));
        fire(() => api.setAvailability(id, next));
      },

      upsertUser(user) {
        const isNew = !stateRef.current.users.some((u) => u.id === user.id);
        fire(async () => {
          const saved = isNew ? await api.createUser(user) : await api.updateUser(user.id, user);
          if (saved) commit((s) => ({ ...s, users: s.users.map((u) => (u.id === user.id ? saved : u)) }));
        });
        commit((s) => {
          const exists = s.users.some((u) => u.id === user.id);
          return { ...s, users: exists ? s.users.map((u) => (u.id === user.id ? { ...u, ...user } : u)) : [...s.users, user] };
        });
      },
      deleteUser(id) {
        commit((s) => ({ ...s, users: s.users.filter((u) => u.id !== id) }));
        fire(() => api.deleteUser(id));
      },

      // method: "QRIS" (customer, awaits verification) | "CASH" (kasir walk-in, goes straight to kitchen)
      // Always async: resolves to the saved Order (server-numbered in API mode).
      async placeOrder({ tableCode, items, method = "QRIS", proof = null, uniqueCode = 0, source = "CUSTOMER", handledBy = "", checkoutId = null }) {
        if (isApiMode) {
          let order;
          if (method === "CASH") {
            order = await remote(() => api.manualOrder(toCartInput(tableCode, items)));
          } else {
            const proofUrl = await remote(() => uploadIfDataUrl(proof, "proof", { checkoutId }));
            const res = await remote(() => api.confirmPaid(TENANT_SLUG, checkoutId, proofUrl || null));
            order = res.order;
            writeTrack({ ...readTrack(), [order.id]: res.publicToken });
          }
          commit((s) => ({ ...s, orders: [order, ...s.orders.filter((o) => o.id !== order.id)] }), {
            name: "order:placed",
            orderId: order.id,
            tableCode,
            total: order.total,
            method,
            uid: `api-${order.id}-new`,
          });
          return order;
        }
        const cur = stateRef.current;
        const seq = cur.orderSeq + 1;
        const id = orderIdFromSeq(seq, cur.settings?.orderPrefix);
        const table = cur.tables.find((t) => t.code === tableCode);
        const sub = items.reduce((sum, i) => sum + i.price * i.qty, 0);
        const totals = computeTotals(sub, cur.settings, uniqueCode);
        const nowIso = new Date().toISOString();
        const order = {
          id,
          tableCode,
          zone: table?.zone || "reguler",
          items,
          subtotal: totals.subtotal,
          serviceFee: totals.service,
          tax: totals.tax,
          uniqueCode,
          total: totals.total,
          method,
          source,
          proof,
          status: method === "CASH" ? ORDER_STATUS.PREPARING : ORDER_STATUS.PENDING,
          voidReason: "",
          handledBy,
          prints: [],
          createdAt: nowIso,
          updatedAt: nowIso,
        };
        commit((s) => ({ ...s, orderSeq: seq, orders: [order, ...s.orders] }), {
          name: "order:placed",
          orderId: id,
          tableCode,
          total: order.total,
          method,
        });
        return order;
      },
      setOrderStatus(id, status, actor) {
        const nowIso = new Date().toISOString();
        commit(
          (s) => ({
            ...s,
            orders: s.orders.map((o) =>
              o.id === id ? { ...o, status, updatedAt: nowIso, handledBy: actor || o.handledBy } : o
            ),
          }),
          { name: "order:status", orderId: id, status }
        );
        fire(() => api.setOrderStatus(id, status));
      },
      cancelOrder(id, reason, actor) {
        const nowIso = new Date().toISOString();
        commit(
          (s) => ({
            ...s,
            orders: s.orders.map((o) =>
              o.id === id
                ? { ...o, status: ORDER_STATUS.CANCELLED, voidReason: reason || "Dibatalkan kasir", updatedAt: nowIso, handledBy: actor || o.handledBy }
                : o
            ),
          }),
          { name: "order:status", orderId: id, status: ORDER_STATUS.CANCELLED }
        );
        fire(() => api.voidOrder(id, reason || "Dibatalkan kasir"));
      },

      // Every receipt print (first or reprint) is logged on the order for the owner's audit.
      logPrint(id, by) {
        const entry = { at: new Date().toISOString(), by: by || "-" };
        commit((s) => ({ ...s, orders: s.orders.map((o) => (o.id === id ? { ...o, prints: [...(o.prints || []), entry] } : o)) }));
        fire(() => api.logPrint(id));
      },
      // Kasir closes a shift: the recap (expected vs counted cash) is kept for the owner.
      closeShift(record) {
        commit((s) => ({ ...s, shifts: [record, ...(s.shifts || [])] }), { name: "shift:closed", shiftId: record.id });
        fire(() => api.closeShift(record));
      },

      resetDemo() {
        if (isApiMode) return; // demo-only: production data is never wiped from the UI
        const fresh = seeded(Date.now());
        commit(() => fresh);
      },
    }),
    [commit, remote, fire, debounced, saveBrand]
  );

  const value = useMemo(() => ({ ...state, hydrated, syncStatus, ...actions }), [state, hydrated, syncStatus, actions]);

  return <PosContext.Provider value={value}>{children}</PosContext.Provider>;
}

export function usePosDemo() {
  const ctx = useContext(PosContext);
  if (!ctx) throw new Error("usePosDemo must be used inside <PosDemoProvider>");
  return ctx;
}
