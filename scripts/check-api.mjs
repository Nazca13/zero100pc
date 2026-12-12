// Self-check for src/lib/api.js helpers. Run: node scripts/check-api.mjs
import assert from "node:assert/strict";

const { diffOrderEvents, toCartInput } = await import("../src/lib/api.js");

const a = { id: "Z-1", status: "PENDING_VERIFICATION", tableCode: "VIP-04", total: 1000, method: "QRIS" };
const ev = diffOrderEvents([a], [{ ...a, status: "PREPARING" }, { ...a, id: "Z-2" }]);
assert.deepEqual(
  ev.map((e) => [e.name, e.orderId, e.status]),
  [
    ["order:status", "Z-1", "PREPARING"],
    ["order:placed", "Z-2", undefined],
  ]
);
assert.equal(diffOrderEvents([a], [a]).length, 0, "unchanged orders emit nothing");

const cart = toCartInput("REG-01", [{ menuId: "m01", qty: 2, price: 999, variants: { level: "3" }, note: "x", name: "n" }]);
assert.deepEqual(cart, { tableCode: "REG-01", items: [{ menuId: "m01", qty: 2, picks: { level: "3" }, note: "x" }] }, "price never sent");

console.log("api helpers OK");
