import { MessageCircle, Phone, Video } from "lucide-react";
import { liveDiscount, originalPriceOf } from "./offer";

/**
 * Consultation modes an astrologer offers, with their per-minute price (rupees).
 * Mode keys match the backend: chat | call (voice) | video.
 */
const MODES = [
  { key: "chat", label: "Chat", icon: MessageCircle, price: (a) => a.chatPrice, on: () => true },
  { key: "call", label: "Call", icon: Phone, price: (a) => a.callPrice ?? a.voicePrice ?? a.chatPrice, on: (a) => (a.supportsCall ?? true) || isFreeMode(a, "call") },
  { key: "video", label: "Video", icon: Video, price: (a) => a.videoPrice, on: (a) => Boolean(a.supportsVideo) || isFreeMode(a, "video") },
];

/** Free for this viewer right now (the server sends `freeModes` only to users who haven't had their free session). */
export const isFreeMode = (a, mode) => Boolean(a?.freeModes?.includes(mode));

/**
 * Can `mode` be started right now? `availableModes` comes from the astrologer's live presence (they choose
 * which modes to take when going online, e.g. chat only). Without it (mock data) every offered mode is open.
 */
export const isModeAvailable = (a, mode) => (a.availableModes ? Boolean(a.availableModes[mode]) : true);

/**
 * Offered modes with their price; `available`: can be started right now (online and switched on).
 * `original`: the normal price while a special offer covers the mode (shown struck through), else null. Once the
 * offer is over on this device's clock, `price` goes back to the normal price.
 */
export function astrologerModes(a, now = Date.now()) {
  const running = Boolean(liveDiscount(a, now));
  return MODES.filter((m) => m.on(a)).map((m) => {
    const offerOf = originalPriceOf(a, m.key);
    const price = m.price(a);
    return {
      key: m.key,
      label: m.label,
      icon: m.icon,
      price: offerOf != null && !running ? offerOf : price,
      original: offerOf != null && running && offerOf > price ? offerOf : null,
      free: isFreeMode(a, m.key),
      available: a.status === "online" && isModeAvailable(a, m.key),
    };
  });
}

export const MODE_FILTERS = MODES.map(({ key, label, icon }) => ({ key, label, icon }));
