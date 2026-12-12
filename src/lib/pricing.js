// Order math shared by cart, checkout, order creation and receipts.
export function computeTotals(subtotal, settings, uniqueCode = 0) {
  const s = settings || {};
  const value = Number(s.serviceValue) || 0;
  const service = s.serviceType === "percent" ? Math.round((subtotal * value) / 100) : s.serviceType === "fixed" ? value : 0;
  const tax = Math.round(((subtotal + service) * (Number(s.taxPercent) || 0)) / 100);
  return { subtotal, service, tax, uniqueCode, total: subtotal + service + tax + uniqueCode };
}

const toMin = (hhmm) => {
  const [h, m] = (hhmm || "0:0").split(":").map(Number);
  return h * 60 + m;
};

// Open when the manual switch is on and, if a schedule is used, the clock is inside it (may cross midnight).
export function isStoreOpen(settings, now = new Date()) {
  if (!settings?.storeOpen) return false;
  if (!settings.useSchedule) return true;
  const t = now.getHours() * 60 + now.getMinutes();
  const a = toMin(settings.openTime);
  const b = toMin(settings.closeTime);
  return a <= b ? t >= a && t < b : t >= a || t < b;
}
