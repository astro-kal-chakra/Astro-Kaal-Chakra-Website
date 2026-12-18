import { http } from "../http";

/**
 * Tarot "pick your cards" in a session (backend: /web/tarot). The astrologer asks for N cards in the chat or on a
 * call; the user picks N face-down cards (positions 0-77) and the server says which cards they were.
 */
export const tarotService = {
  /** @returns {Promise<{ id, sessionId, count, status: "waiting"|"picked"|"cancelled", cards: { index, key, name: {en,hi}, meaning: {en,hi} }[] }>} */
  get(requestId) {
    return http(`/tarot/requests/${encodeURIComponent(requestId)}`, { cache: "no-store" });
  },
  /** Sends the picked positions; resolves with the request (status "picked" and the cards). */
  pick(requestId, positions) {
    return http(`/tarot/requests/${encodeURIComponent(requestId)}/pick`, { method: "POST", body: { positions } });
  },
};

/** Picture of a card by its key (public/images/tarot/<key>.jpg). */
export const tarotImage = (key) => `/images/tarot/${key}.jpg`;
