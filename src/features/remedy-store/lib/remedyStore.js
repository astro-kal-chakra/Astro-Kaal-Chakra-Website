import { formatDate } from "@/lib/utils/format";

export const DOSHA_TEXT = {
  manglik: { name: "Manglik dosha", short: "Manglik" },
  sadesati: { name: "Shani Sade Sati", short: "Sade Sati" },
  kaalsarp: { name: "Kaal Sarp dosha", short: "Kaal Sarp" },
  pitra: { name: "Pitra dosha", short: "Pitra" },
};
export const doshaName = (k) => DOSHA_TEXT[k]?.name || k;
export const doshaShort = (k) => DOSHA_TEXT[k]?.short || k;

export const BAND_TEXT = { morning: "Morning", afternoon: "Afternoon", evening: "Evening", night: "Night" };

export const EXPERT_SORTS = [
  { value: "rating", label: "Top rated" },
  { value: "price", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
  { value: "experience", label: "Most experienced" },
];

export const STATUS_TEXT = { confirmed: "Booked", completed: "Completed", cancelled: "Cancelled" };
export const STATUS_TONE = { confirmed: "brand", completed: "success", cancelled: "neutral" };

/** "2026-12-21" (an India date) → a Date at noon India time, safe for weekday / day formatting. */
export const dateOfKey = (key) => new Date(`${key}T12:00:00+05:30`);
export const weekdayShort = (key) => formatDate(dateOfKey(key), "en", { weekday: "short" });
export const dayNumber = (key) => formatDate(dateOfKey(key), "en", { day: "numeric" });
export const monthShort = (key) => formatDate(dateOfKey(key), "en", { month: "short" });
export const longDay = (key) => formatDate(dateOfKey(key), "en", { weekday: "long", day: "numeric", month: "long" });

/** 10:30 am (India time) */
export const timeText = (ms) => formatDate(ms, "en", { hour: "numeric", minute: "2-digit" });
/** Sat, 21 Dec · 10:30 am to 11:00 am */
export const slotText = (startAt, endAt) =>
  `${formatDate(startAt, "en", { weekday: "short", day: "numeric", month: "short" })} · ${timeText(startAt)}${endAt ? ` to ${timeText(endAt)}` : ""}`;

/** "In 2 days" / "In 3 hours" / "In 12 minutes" / "Now" */
export function startsInText(startAt, now) {
  const ms = startAt - now;
  if (ms <= 0) return "Now";
  const m = Math.round(ms / 60000);
  if (m < 60) return `In ${m} minute${m === 1 ? "" : "s"}`;
  const h = Math.round(m / 60);
  if (h < 48) return `In ${h} hour${h === 1 ? "" : "s"}`;
  const d = Math.round(h / 24);
  return `In ${d} days`;
}

const ERRORS = {
  REMEDY_STORE_OFF: "Remedy bookings are not available right now.",
  SLOT_TAKEN: "Someone just booked this time. Please pick another slot.",
  OFFER_UNAVAILABLE: "This astrologer is not taking this remedy right now. Please choose another expert.",
  INSUFFICIENT_BALANCE: "Not enough balance in your wallet.",
  CANCEL_TOO_LATE: "This booking can no longer be cancelled.",
  CANNOT_CANCEL: "This booking can no longer be cancelled.",
  REFUND_ALREADY_REQUESTED: "A refund was already requested for this booking.",
  CANNOT_REPORT: "A problem can no longer be reported for this booking.",
  ALREADY_RATED: "You have already rated this booking.",
  CANNOT_RATE: "You can rate a remedy once it is done.",
  PROFILE_NOT_FOUND: "That birth profile was not found. Please choose again.",
};

/** Text for an API error: known codes first, the server's own message for validation, else a general line. */
export function remedyErrorText(err) {
  if (!err?.status) return "Couldn't reach the server. Check your connection and try again.";
  if (["VALIDATION_ERROR", "REASON_REQUIRED", "CANCEL_TOO_LATE", "CANNOT_REPORT"].includes(err.code) && err.message) return err.message;
  return ERRORS[err.code] || err.message || "Something went wrong. Please try again.";
}

/** Where to come back to after a wallet recharge (read by ContinueBookingLink on the payment result page). */
const RESUME_KEY = "akc_remedy_resume";
export function saveResume(href, title) {
  try {
    sessionStorage.setItem(RESUME_KEY, JSON.stringify({ href, title, at: Date.now() }));
  } catch {
    /* private mode */
  }
}
export function readResume() {
  try {
    const r = JSON.parse(sessionStorage.getItem(RESUME_KEY) || "null");
    if (r?.href && Date.now() - r.at < 2 * 3600_000) return r;
  } catch {
    /* ignore */
  }
  return null;
}
export function clearResume() {
  try {
    sessionStorage.removeItem(RESUME_KEY);
  } catch {
    /* ignore */
  }
}
