import { env } from "@/config/site";
import { http } from "../http";

/**
 * Voice messages in chat sessions (backend: /web/voice). Off until the dashboard turns them on;
 * an older backend without the route counts as off, so the mic simply doesn't show.
 */
export const voiceService = {
  /** @returns {Promise<{ enabled: boolean, maxSeconds: number }>} */
  async config() {
    if (env.useMocks) return { enabled: false, maxSeconds: 300 };
    try {
      const c = await http("/voice/config", { cache: "no-store" });
      return { enabled: Boolean(c?.enabled), maxSeconds: c?.maxSeconds || 300 };
    } catch {
      return { enabled: false, maxSeconds: 300 };
    }
  },

  /** Uploads the recording and sends it as a chat message; returns the message (website shape). */
  async send(sessionId, blob, durationSec, clientId) {
    const ext = /mp4|m4a|aac/.test(blob.type) ? "m4a" : "webm";
    const form = new FormData();
    form.append("file", blob, `voice.${ext}`);
    form.append("durationSec", String(Math.max(1, Math.round(durationSec))));
    if (clientId) form.append("clientMsgId", clientId);
    return http(`/voice/sessions/${encodeURIComponent(sessionId)}`, { method: "POST", body: form });
  },
};
