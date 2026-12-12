"use client";

import { useMemo, useSyncExternalStore } from "react";

// Per-table cart + checkout session, persisted in localStorage and shared across routes/tabs.
const KEY = "zero100.cart.v1";
const SSR = "__ssr__";
const listeners = new Set();

function read() {
  try {
    return window.localStorage.getItem(KEY) || "";
  } catch {
    return "";
  }
}

function subscribe(fn) {
  listeners.add(fn);
  const onStorage = (e) => {
    if (e.key === KEY) fn();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(fn);
    window.removeEventListener("storage", onStorage);
  };
}

function load() {
  try {
    return JSON.parse(read() || "{}");
  } catch {
    return {};
  }
}

function save(all) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    // ignore quota errors
  }
  listeners.forEach((fn) => fn());
}

// checkoutId/qrisPayload/serverTotal are only filled in API mode (server-built checkout session).
const CHECKOUT_RESET = { deadline: 0, unique: 0, proof: null, checkoutId: null, qrisPayload: null, serverTotal: 0 };
const EMPTY = { lines: [], orderId: null, ...CHECKOUT_RESET };

function patch(table, fn) {
  const all = load();
  const cur = { ...EMPTY, ...(all[table] || {}) };
  all[table] = fn(cur);
  save(all);
}

export function cartActions(table) {
  return {
    addLine(line) {
      patch(table, (c) => {
        const found = c.lines.find((l) => l.key === line.key);
        const lines = found
          ? c.lines.map((l) => (l.key === line.key ? { ...l, qty: l.qty + line.qty } : l))
          : [...c.lines, line];
        return { ...c, lines, ...CHECKOUT_RESET };
      });
    },
    setQty(key, qty) {
      patch(table, (c) => ({
        ...c,
        ...CHECKOUT_RESET,
        lines: qty <= 0 ? c.lines.filter((l) => l.key !== key) : c.lines.map((l) => (l.key === key ? { ...l, qty } : l)),
      }));
    },
    clearLines() {
      patch(table, (c) => ({ ...c, lines: [], ...CHECKOUT_RESET }));
    },
    setCheckout(data) {
      patch(table, (c) => ({ ...c, ...data }));
    },
    setOrder(orderId) {
      patch(table, (c) => ({ ...c, orderId, lines: [], ...CHECKOUT_RESET }));
    },
    clearOrder() {
      patch(table, (c) => ({ ...c, orderId: null }));
    },
  };
}

export function useCart(table) {
  const raw = useSyncExternalStore(subscribe, read, () => SSR);
  return useMemo(() => {
    if (raw === SSR) return { ready: false, ...EMPTY, count: 0, subtotal: 0 };
    let all = {};
    try {
      all = JSON.parse(raw || "{}");
    } catch {
      all = {};
    }
    const cur = { ...EMPTY, ...(all[table] || {}) };
    return {
      ready: true,
      ...cur,
      count: cur.lines.reduce((s, l) => s + l.qty, 0),
      subtotal: cur.lines.reduce((s, l) => s + l.qty * l.price, 0),
    };
  }, [raw, table]);
}
