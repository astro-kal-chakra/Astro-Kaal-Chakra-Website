/**
 * Special offers (an astrologer's limited-time discount). While one runs the API sends the OFFER price as
 * chatPrice / callPrice / videoPrice and `discount` = { percent, modes, endsAt, originalChatPrice, ... } (rupees).
 * Without `discount` (no offer, or an older API) everything shows exactly as before.
 */
const ORIGINAL = { chat: "originalChatPrice", call: "originalCallPrice", video: "originalVideoPrice" };

/** The running offer, or null (none / already over on this device's clock). */
export const liveDiscount = (a, now = Date.now()) => (a?.discount && a.discount.endsAt > now ? a.discount : null);

/** Normal price of a mode the offer covers (rupees), else null. */
export function originalPriceOf(a, mode) {
  const d = a?.discount;
  if (!d || !(d.modes ?? []).includes(mode)) return null;
  const v = d[ORIGINAL[mode]];
  return typeof v === "number" && v > 0 ? v : null;
}

/** "45 min" / "1 hr 5 min" left. */
export function offerLeft(endsAt, now = Date.now()) {
  const m = Math.max(1, Math.ceil((endsAt - now) / 60000));
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  return m % 60 ? `${h} hr ${m % 60} min` : `${h} hr`;
}
