import { env } from "@/config/site";
import { http } from "../http";

/**
 * Recharge popup after a session (backend: /web/recharge-nudge). The backend decides; when it is off, or an
 * older backend has no such route, the answer is `{ show: false }` and nothing shows.
 */
export const rechargeNudgeService = {
  /**
   * @returns {Promise<{ show: false } | { show: true, reason: "free" | "low", balance: number, lowBalance: number,
   *   pack: null | { id: string, amount: number, bonusAmount: number, creditAmount: number, label: string | null,
   *   offer: "first" | "festival" | null, popular: boolean, endsAt: number | null } }>} rupees
   */
  async check(sessionId) {
    if (env.useMocks) return { show: false };
    try {
      const n = await http(`/recharge-nudge/sessions/${encodeURIComponent(sessionId)}`, { cache: "no-store" });
      return n?.show ? n : { show: false };
    } catch {
      return { show: false };
    }
  },
};
