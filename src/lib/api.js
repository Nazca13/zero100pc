// REST client for the real backend. Language-agnostic: any server that implements
// docs/openapi.yaml works. Set NEXT_PUBLIC_API_URL (e.g. https://api.outlet.id/v1) to switch the
// app from the offline demo store to this client; leave it empty to keep the demo.

export const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/+$/, "");
export const isApiMode = API_BASE !== "";

export class ApiError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

function token() {
  try {
    // same key as SESSION_KEY in demoSupabase.js (kept import-free so node can self-check this file)
    return JSON.parse(window.localStorage.getItem("zero100.auth.session.v1") || "null")?.access_token || null;
  } catch {
    return null;
  }
}

/** One fetch wrapper: JSON in/out, bearer token, Error schema → ApiError. */
export async function request(method, path, body, { auth = true, signal } = {}) {
  const headers = { Accept: "application/json" };
  const isForm = typeof FormData !== "undefined" && body instanceof FormData;
  if (body !== undefined && !isForm) headers["Content-Type"] = "application/json";
  const t = auth && token();
  if (t) headers.Authorization = `Bearer ${t}`;

  let res;
  try {
    res = await fetch(API_BASE + path, {
      method,
      headers,
      body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
      cache: "no-store",
      signal,
    });
  } catch (err) {
    if (err.name === "AbortError") throw err;
    throw new ApiError(0, "NETWORK", "Tidak bisa terhubung ke server. Periksa koneksi.");
  }
  if (res.status === 204) return null;
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new ApiError(res.status, data?.code || `HTTP_${res.status}`, data?.message || `Permintaan gagal (${res.status})`, data?.details);
  }
  return data;
}

const enc = encodeURIComponent;

function dataUrlToBlob(dataUrl) {
  const [head, b64] = dataUrl.split(",");
  const mime = /data:([^;]+)/.exec(head)?.[1] || "application/octet-stream";
  const bin = atob(b64);
  const buf = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
  return new Blob([buf], { type: mime });
}

/** Uploads a data: URL (what Dropzone/fileToDataUrl produce) and returns the hosted URL. Plain URLs pass through. */
export async function uploadIfDataUrl(value, kind, extra = {}) {
  if (!value || !value.startsWith("data:")) return value;
  const form = new FormData();
  form.append("file", dataUrlToBlob(value), `${kind}`);
  form.append("kind", kind);
  for (const [k, v] of Object.entries(extra)) form.append(k, v);
  const { url } = await request("POST", "/uploads", form, { auth: kind !== "proof" });
  return url;
}

// Every endpoint the frontend calls, named after the UI action. Paths mirror docs/openapi.yaml.
export const api = {
  // auth
  login: (email, password) => request("POST", "/auth/login", { email, password }, { auth: false }),
  updateMe: (patch) => request("PATCH", "/auth/me", patch),

  // public storefront (no login)
  publicTenant: (slug) => request("GET", `/public/tenants/${enc(slug)}`, undefined, { auth: false }),
  publicTables: (slug) => request("GET", `/public/tenants/${enc(slug)}/tables`, undefined, { auth: false }),
  publicMenu: (slug) => request("GET", `/public/tenants/${enc(slug)}/menu`, undefined, { auth: false }),
  checkout: (slug, cart) => request("POST", `/public/tenants/${enc(slug)}/checkout`, cart, { auth: false }),
  confirmPaid: (slug, checkoutId, proofUrl) =>
    request("POST", `/public/tenants/${enc(slug)}/orders`, { checkoutId, proofUrl }, { auth: false }),
  publicOrder: (id, publicToken) => request("GET", `/public/orders/${enc(id)}?token=${enc(publicToken)}`, undefined, { auth: false }),

  // staff
  tenant: () => request("GET", "/tenant"),
  updateBrand: (patch) => request("PATCH", "/tenant/brand", patch),
  updateSettings: (patch) => request("PATCH", "/tenant/settings", patch),
  saveQris: (staticQris) => request("PUT", "/tenant/qris", { staticQris }),

  tables: () => request("GET", "/tables"),
  addTable: (table) => request("POST", "/tables", table),
  removeTable: (code) => request("DELETE", `/tables/${enc(code)}`),

  categories: () => request("GET", "/categories"),
  addCategory: (name) => request("POST", "/categories", { name }),
  reorderCategories: (names) => request("PUT", "/categories/order", { names }),
  removeCategory: (name) => request("DELETE", `/categories/${enc(name)}`),

  createMenuItem: (item) => request("POST", "/menu-items", item),
  updateMenuItem: (id, item) => request("PUT", `/menu-items/${enc(id)}`, item),
  deleteMenuItem: (id) => request("DELETE", `/menu-items/${enc(id)}`),
  setAvailability: (id, available) => request("PATCH", `/menu-items/${enc(id)}/availability`, { available }),

  users: () => request("GET", "/users"),
  createUser: (user) => request("POST", "/users", user),
  updateUser: (id, patch) => request("PATCH", `/users/${enc(id)}`, patch),
  deleteUser: (id) => request("DELETE", `/users/${enc(id)}`),

  orders: (params = {}) => request("GET", `/orders?${new URLSearchParams(params)}`),
  manualOrder: (cart) => request("POST", "/orders/manual", cart),
  setOrderStatus: (id, status) => request("PATCH", `/orders/${enc(id)}/status`, { status }),
  voidOrder: (id, reason) => request("POST", `/orders/${enc(id)}/void`, { reason }),
  logPrint: (id) => request("POST", `/orders/${enc(id)}/prints`),

  shifts: (params = {}) => request("GET", `/shifts?${new URLSearchParams(params)}`),
  closeShift: (shift) => request("POST", "/shifts", shift),

  restoreBackup: (data) => request("POST", "/backup/restore", data),
};

/** Cart lines / order items → CartInput (prices are recomputed by the server, never trusted). */
export const toCartInput = (tableCode, items) => ({
  tableCode,
  items: items.map((i) => ({ menuId: i.menuId, qty: i.qty, picks: i.variants || i.picks || {}, note: i.note || "" })),
});

/** Orders that changed between two snapshots, as the same events the demo emits. */
export function diffOrderEvents(prev, next) {
  const before = new Map(prev.map((o) => [o.id, o]));
  const events = [];
  for (const o of next) {
    const old = before.get(o.id);
    if (!old) events.push({ name: "order:placed", orderId: o.id, tableCode: o.tableCode, total: o.total, method: o.method, uid: `api-${o.id}-new` });
    else if (old.status !== o.status) events.push({ name: "order:status", orderId: o.id, status: o.status, uid: `api-${o.id}-${o.status}` });
  }
  return events;
}
