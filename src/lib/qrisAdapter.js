// Isolated QRIS plug-in wrapper. UI code must ONLY call generateDynamicQRIS() from here.
// The engine itself lives in ./qris (compiled JS from the qris-dynamic package).
import { convertQRIS, validateQRIS } from "./qris";

// Demo merchant string (valid CRC). Replace via Owner > White-Label > Static QRIS.
export const DEMO_STATIC_QRIS =
  "00020101021126560014ID.CO.QRIS.WWW0115ID10234567890120208936000000303UMI51440014ID.CO.QRIS.WWW0215ID10234567890120303UMI5204581253033605802ID5915ZERO100 PC CAFE6006MALANG61056514563048205";

export const QRIS_EXPIRY_SECONDS = 15 * 60;

/**
 * @param {{ staticQrisString: string, amount: number, orderId: string }} input
 * @returns {{ ok: boolean, payload: string, amount: number, orderId: string,
 *             expirySeconds: number, errors: string[] }}
 */
export function generateDynamicQRIS({ staticQrisString, amount, orderId }) {
  const base = {
    amount,
    orderId,
    expirySeconds: QRIS_EXPIRY_SECONDS,
  };

  // === PLUG YOUR EXISTING STATIC-TO-DYNAMIC QRIS ENGINE HERE ===
  // Already wired to ./qris (your qris-dynamic engine). To swap engines, replace the
  // two calls below; keep the returned shape so checkout/kasir screens stay untouched.
  const source = (staticQrisString || DEMO_STATIC_QRIS).trim();
  const check = validateQRIS(source);
  if (!check.valid) {
    return { ...base, ok: false, payload: "", errors: check.errors };
  }
  if (!Number.isInteger(amount) || amount <= 0) {
    return { ...base, ok: false, payload: "", errors: ["Nominal tidak valid"] };
  }
  const payload = convertQRIS(source, { amount });
  // === END PLUG ===

  return { ...base, ok: true, payload, errors: [] };
}

export function checkStaticQRIS(staticQrisString) {
  return validateQRIS((staticQrisString || "").trim());
}
