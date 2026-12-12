import { ORDER_STATUS } from "@/data/mockData";

const ms = (iso) => new Date(iso).getTime();

/** A kasir's shift starts after their last close today, or at midnight. `shifts` is newest first. */
export function shiftStart(shifts, by, now = Date.now()) {
  const sod = new Date(now);
  sod.setHours(0, 0, 0, 0);
  const last = (shifts || []).find((s) => s.by === by && ms(s.closedAt) >= sod.getTime());
  return last ? new Date(last.closedAt) : sod;
}

/** Money and receipt totals for orders a kasir handled in [from, to]. Unverified orders don't count. */
export function summarizeShift(orders, by, from, to = new Date()) {
  const mine = orders.filter(
    (o) => o.handledBy === by && o.status !== ORDER_STATUS.PENDING && ms(o.createdAt) >= from.getTime() && ms(o.createdAt) <= to.getTime()
  );
  const ok = mine.filter((o) => o.status !== ORDER_STATUS.CANCELLED);
  const voids = mine.filter((o) => o.status === ORDER_STATUS.CANCELLED);
  const sum = (list) => list.reduce((s, o) => s + o.total, 0);
  const cash = ok.filter((o) => o.method === "CASH");
  const qris = ok.filter((o) => o.method !== "CASH");
  return {
    orderCount: ok.length,
    cashCount: cash.length,
    cashTotal: sum(cash),
    qrisCount: qris.length,
    qrisTotal: sum(qris),
    voidCount: voids.length,
    voidTotal: sum(voids),
    printCount: mine.reduce((n, o) => n + (o.prints?.length || 0), 0),
    reprintCount: mine.reduce((n, o) => n + Math.max(0, (o.prints?.length || 0) - 1), 0),
  };
}

export function shiftRecord({ by, openedAt, closedAt, summary, openingCash, countedCash, note = "" }) {
  const expectedCash = openingCash + summary.cashTotal;
  return {
    id: `SH-${new Date(closedAt).getTime().toString(36).toUpperCase()}-${by.slice(0, 2).toUpperCase()}`,
    by,
    openedAt: new Date(openedAt).toISOString(),
    closedAt: new Date(closedAt).toISOString(),
    ...summary,
    openingCash,
    expectedCash,
    countedCash,
    diff: countedCash - expectedCash,
    note,
  };
}

/** Demo history: one closed shift per kasir per past day, a couple with a small cash shortfall. */
export function seedShifts(orders, now = Date.now()) {
  const sod = new Date(now);
  sod.setHours(0, 0, 0, 0);
  const groups = new Map();
  for (const o of orders) {
    if (!o.handledBy || ms(o.createdAt) >= sod.getTime()) continue;
    const d = new Date(o.createdAt);
    const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}|${o.handledBy}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(o);
  }
  let i = 0;
  const shifts = [];
  for (const [key, list] of groups) {
    const by = key.split("|")[1];
    const from = new Date(Math.min(...list.map((o) => ms(o.createdAt))) - 10 * 60000);
    const to = new Date(Math.max(...list.map((o) => ms(o.updatedAt))) + 20 * 60000);
    const summary = summarizeShift(list, by, from, to);
    const openingCash = 200000;
    const short = i++ % 9 === 4 ? 5000 : 0;
    shifts.push(
      shiftRecord({ by, openedAt: from, closedAt: to, summary, openingCash, countedCash: openingCash + summary.cashTotal - short, note: short ? "Kembalian kurang" : "" })
    );
  }
  return shifts.sort((a, b) => ms(b.closedAt) - ms(a.closedAt));
}
