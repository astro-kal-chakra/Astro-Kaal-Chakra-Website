import { env } from "@/config/site";
import { ApiError, http } from "../http";

/**
 * Remedy Store: the user books a remedy (catalogue made by our team) with an astrologer for a date and time,
 * pays from the wallet, and it happens on a Google Meet video call (link made automatically).
 * Website API: /web/remedy-store (cookie auth, money in rupees, times in ms). Switched on from the dashboard:
 * while off, `home()` answers { enabled: false } and the other calls fail with REMEDY_STORE_OFF (403).
 * Mock mode (no API configured) treats the store as off.
 */

const BASE = "/remedy-store";
const off = () => Promise.reject(new ApiError("Remedy bookings are not available right now", { status: 403, code: "REMEDY_STORE_OFF" }));

export const REMEDY_CONCERN_MAX = 500;
export const REMEDY_REVIEW_MAX = 1000;
export const REMEDY_BOOKING_TABS = ["upcoming", "past", "cancelled"];

export const remedyStoreService = {
  /** { enabled, categories, popular, suggested: { doshas, remedies } | null, needBirthDetails, wishlist, doshaKeys } */
  async home() {
    if (env.useMocks) return { enabled: false };
    return http(`${BASE}/home`, { cache: "no-store" });
  },

  /** { items: cards[], category } */
  list({ category, q, dosha, page } = {}) {
    if (env.useMocks) return off();
    return http(`${BASE}/remedies`, { query: { category, q: q?.trim() || undefined, dosha, page }, cache: "no-store" });
  },

  /** One remedy by slug, code or id (with reviews, similar, wished). */
  detail(ref, opts = {}) {
    if (env.useMocks) return off();
    return http(`${BASE}/remedies/${encodeURIComponent(ref)}`, { cache: "no-store", ...opts });
  },

  /** Every slug, for the sitemap (empty while the store is off). */
  async listSlugs() {
    if (env.useMocks) return [];
    const out = [];
    for (let page = 1; page <= 10; page += 1) {
      const r = await http(`${BASE}/remedies`, { query: { page }, next: { revalidate: 3600 } });
      out.push(...(r?.items || []).map((x) => x.slug).filter(Boolean));
      if ((r?.items || []).length < 30) break;
    }
    return out;
  },

  /** { remedy, experts: [{ offerId, astrologer, price, discountPercent, discount, net }] }. sort: rating | price | price_desc | experience */
  experts(ref, { sort, language } = {}) {
    if (env.useMocks) return off();
    return http(`${BASE}/remedies/${encodeURIComponent(ref)}/experts`, { query: { sort, language }, cache: "no-store" });
  },

  /** { days: [{ date: "YYYY-MM-DD", available }], bookingDays } (India dates) */
  days(offerId) {
    if (env.useMocks) return off();
    return http(`${BASE}/offers/${encodeURIComponent(offerId)}/days`, { cache: "no-store" });
  },

  /** { date, durationMinutes, groups: [{ key: morning|afternoon|evening|night, slots: [{ startAt, endAt }] }] } */
  slots(offerId, date) {
    if (env.useMocks) return off();
    return http(`${BASE}/offers/${encodeURIComponent(offerId)}/slots`, { query: { date }, cache: "no-store" });
  },

  /** { bill: { price, discountPercent, discount, net, gstPercent, gst, convenienceFee, total }, balance, remedy, astrologer, cancelBeforeHours } */
  quote(offerId, startAt) {
    if (env.useMocks) return off();
    return http(`${BASE}/quote`, { method: "POST", body: { offerId, startAt: startAt || undefined } });
  },

  /**
   * Book and pay from the wallet. `clientKey` is reused when retrying the same attempt (never charged twice).
   * Errors: INSUFFICIENT_BALANCE (402, data.need / data.balance / data.minRequired), SLOT_TAKEN (409),
   * OFFER_UNAVAILABLE (404), PROFILE_NOT_FOUND (400), REMEDY_STORE_OFF (403).
   * @returns {{ booking: object, duplicate?: boolean }}
   */
  book({ offerId, startAt, concern, profileId, clientKey }) {
    if (env.useMocks) return off();
    return http(`${BASE}/bookings`, { method: "POST", body: { offerId, startAt, concern: concern?.trim() || undefined, profileId: profileId || undefined, clientKey } });
  },

  /** My bookings for one tab, in the account list shape { items, total, hasMore }. */
  async bookings(tab = "upcoming") {
    if (env.useMocks) return { items: [], total: 0, hasMore: false };
    const rows = await http(`${BASE}/bookings`, { query: { tab }, cache: "no-store" });
    const items = Array.isArray(rows) ? rows : [];
    return { items, total: items.length, hasMore: false };
  },

  /** One booking with canCancel / canJoin / canReport / canRate / canRequestRefund. */
  booking(id) {
    if (env.useMocks) return off();
    return http(`${BASE}/bookings/${encodeURIComponent(id)}`, { cache: "no-store" });
  },

  /** Until `cancelBeforeHours` before the time. No automatic refund: ask with requestRefund. */
  cancel(id, reason) {
    return http(`${BASE}/bookings/${encodeURIComponent(id)}/cancel`, { method: "POST", body: { reason: reason?.trim() || undefined } });
  },

  /** Opens a support ticket for the refund. → { ticketNo, booking } */
  requestRefund(id, message) {
    return http(`${BASE}/bookings/${encodeURIComponent(id)}/refund-request`, { method: "POST", body: { message: message?.trim() || undefined } });
  },

  /** Something went wrong with the call (holds the astrologer's payment). → { ticketNo, booking } */
  reportProblem(id, reason) {
    return http(`${BASE}/bookings/${encodeURIComponent(id)}/problem`, { method: "POST", body: { reason: reason?.trim() } });
  },

  rate(id, { rating, review }) {
    return http(`${BASE}/bookings/${encodeURIComponent(id)}/rate`, { method: "POST", body: { rating, review: review?.trim() || undefined } });
  },

  /** Remedy cards the user saved. */
  wishlist() {
    if (env.useMocks) return off();
    return http(`${BASE}/wishlist`, { cache: "no-store" });
  },

  /** → { wished, count } */
  setWish(remedyId, on) {
    return http(`${BASE}/wishlist/${encodeURIComponent(remedyId)}`, { method: on ? "PUT" : "DELETE" });
  },
};
