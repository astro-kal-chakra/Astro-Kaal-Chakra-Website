"use client";

import { useEffect, useState } from "react";
import { ArrowRight, Wallet } from "lucide-react";
import { routes } from "@/config/routes";
import { SITE_LOCALE } from "@/config/locale";
import { rechargeNudgeService } from "@/lib/api/services/rechargeNudge.service";
import { formatCurrency } from "@/lib/utils/format";
import { Modal } from "@/components/ui/Modal";
import { ButtonLink } from "@/components/ui/Button";

const SEEN = (id) => `akc:rechargeNudge:${id}`;
const OPEN_DELAY_MS = 1200; // let the summary show first

const seen = (id) => {
  try {
    return Boolean(window.localStorage.getItem(SEEN(id)));
  } catch {
    return false;
  }
};
const markSeen = (id) => {
  try {
    window.localStorage.setItem(SEEN(id), "1");
  } catch {
    // private mode: it may show again on a reload within the window, which is fine
  }
};

// Same gift and timeline as the user app: the box rises from below (0.25 s), the lid pops at 0.93 s with light
// and confetti, then the offer drops in from the top. Reduced motion: everything shows at once, no confetti.
const KEYFRAMES = `
@keyframes akc-rise { 0% { transform: translateY(150px); opacity: 0 } 25% { opacity: 1 } 100% { transform: translateY(0); opacity: 1 } }
@keyframes akc-lid-pop { 0% { transform: translate(0,0) rotate(0) } 100% { transform: translate(-10px,-40px) rotate(-14deg) } }
@keyframes akc-lid-hover { 0%, 100% { transform: translateY(0) } 50% { transform: translateY(-5px) } }
@keyframes akc-glow { 0% { opacity: 0; transform: scale(.3) } 25% { opacity: 1 } 100% { opacity: .7; transform: scale(1.15) } }
@keyframes akc-shadow { 0% { opacity: 0; transform: scaleX(.4) } 100% { opacity: 1; transform: scaleX(1) } }
@keyframes akc-confetti {
  0% { opacity: 0; transform: translate(0,0) rotate(0) }
  5% { opacity: 1 }
  60% { transform: translate(var(--dx), var(--dy)) rotate(calc(var(--rot) * .6)) }
  70% { opacity: 1 }
  100% { opacity: 0; transform: translate(var(--dx), calc(var(--dy) + 34px)) rotate(var(--rot)) }
}
@keyframes akc-drop { 0% { opacity: 0; transform: translateY(-18px) } 100% { opacity: 1; transform: translateY(0) } }
.akc-rise { animation: akc-rise .56s cubic-bezier(.34,1.56,.64,1) .25s both }
.akc-lid-pop { animation: akc-lid-pop .5s cubic-bezier(.34,1.7,.64,1) .93s both; transform-origin: 50% 100% }
.akc-lid-hover { animation: akc-lid-hover 2.6s ease-in-out 1.5s infinite }
.akc-glow { animation: akc-glow 1s ease-out .93s both }
.akc-shadow { animation: akc-shadow .56s ease-out .25s both }
.akc-confetti { animation: akc-confetti 1s cubic-bezier(.2,.7,.3,1) .93s both }
.akc-drop { animation: akc-drop .45s cubic-bezier(.22,1,.36,1) both }
@media (prefers-reduced-motion: reduce) {
  .akc-rise, .akc-shadow, .akc-drop { animation: none }
  .akc-lid-pop { animation: none; transform: translate(-10px,-40px) rotate(-14deg) }
  .akc-lid-hover, .akc-glow { animation: none }
  .akc-confetti { display: none }
}
`;

const RIBBON = ["#FFE7A3", "#FFC83D", "#E9A300"];
const CONFETTI = [
  { a: -165, d: 92, c: "#FFC83D", w: 6, h: 11 }, { a: -145, d: 104, c: "#FF6B6B", w: 7, h: 7 }, { a: -128, d: 86, c: "#4ECDC4", w: 5, h: 12 },
  { a: -112, d: 112, c: "#FF8A1F", w: 6, h: 9 }, { a: -98, d: 96, c: "#A78BFA", w: 7, h: 7 }, { a: -84, d: 116, c: "#34D399", w: 5, h: 11 },
  { a: -70, d: 92, c: "#FFC83D", w: 6, h: 10 }, { a: -54, d: 108, c: "#FF6B6B", w: 5, h: 12 }, { a: -38, d: 88, c: "#4ECDC4", w: 7, h: 7 },
  { a: -18, d: 98, c: "#FF8A1F", w: 6, h: 10 }, { a: -120, d: 62, c: "#E5482D", w: 5, h: 8 }, { a: -62, d: 64, c: "#FFC83D", w: 5, h: 8 },
];
const BODY_W = 112, BODY_H = 84, LID_W = 128, LID_H = 58, STAGE_W = 220, STAGE_H = 196, FLOOR = 16;

function GiftBody() {
  return (
    <svg width={BODY_W} height={BODY_H} viewBox={`0 0 ${BODY_W} ${BODY_H}`} aria-hidden>
      <defs>
        <linearGradient id="akcGiftBody" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FF9F43" />
          <stop offset="1" stopColor="#E0442A" />
        </linearGradient>
        <linearGradient id="akcGiftRibbonV" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={RIBBON[2]} />
          <stop offset="0.45" stopColor={RIBBON[0]} />
          <stop offset="1" stopColor={RIBBON[1]} />
        </linearGradient>
      </defs>
      <rect x="0" y="0" width={BODY_W} height={BODY_H} rx="12" fill="url(#akcGiftBody)" />
      <rect x="4" y="0" width={BODY_W - 8} height="7" fill="#000" opacity="0.12" />
      <rect x="8" y="14" width="6" height={BODY_H - 28} rx="3" fill="#fff" opacity="0.22" />
      <rect x={(BODY_W - 22) / 2} y="0" width="22" height={BODY_H} fill="url(#akcGiftRibbonV)" />
    </svg>
  );
}

function GiftLid() {
  const cx = LID_W / 2;
  const loop = (s) => `M${cx} 31 C ${cx - s * 14} 8, ${cx - s * 42} 4, ${cx - s * 35} 22 C ${cx - s * 31} 31, ${cx - s * 13} 33, ${cx} 31 Z`;
  const hole = (s) => `M${cx - s * 4} 28 C ${cx - s * 13} 15, ${cx - s * 28} 13, ${cx - s * 26} 22 C ${cx - s * 24} 28, ${cx - s * 12} 29, ${cx - s * 4} 28 Z`;
  return (
    <svg width={LID_W} height={LID_H} viewBox={`0 0 ${LID_W} ${LID_H}`} aria-hidden>
      <defs>
        <linearGradient id="akcGiftLid" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFB25B" />
          <stop offset="1" stopColor="#EE5530" />
        </linearGradient>
        <linearGradient id="akcGiftRibbonL" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={RIBBON[2]} />
          <stop offset="0.45" stopColor={RIBBON[0]} />
          <stop offset="1" stopColor={RIBBON[1]} />
        </linearGradient>
        <linearGradient id="akcGiftBow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={RIBBON[0]} />
          <stop offset="1" stopColor={RIBBON[2]} />
        </linearGradient>
      </defs>
      <rect x="0" y="28" width={LID_W} height="30" rx="10" fill="url(#akcGiftLid)" />
      <rect x="6" y="51" width={LID_W - 12} height="5" rx="2.5" fill="#000" opacity="0.10" />
      <rect x="10" y="32" width={LID_W - 20} height="4" rx="2" fill="#fff" opacity="0.25" />
      <rect x={cx - 12} y="28" width="24" height="30" fill="url(#akcGiftRibbonL)" />
      <path d={loop(1)} fill="url(#akcGiftBow)" />
      <path d={loop(-1)} fill="url(#akcGiftBow)" />
      <path d={hole(1)} fill="#D08F00" opacity="0.45" />
      <path d={hole(-1)} fill="#D08F00" opacity="0.45" />
      <rect x={cx - 8} y="21" width="16" height="14" rx="6" fill={RIBBON[1]} />
      <rect x={cx - 5} y="23" width="6" height="4" rx="2" fill="#fff" opacity="0.5" />
    </svg>
  );
}

function GiftStage() {
  const mouth = FLOOR + BODY_H;
  return (
    <div className="pointer-events-none relative mx-auto" style={{ width: STAGE_W, height: STAGE_H }} aria-hidden>
      <div className="akc-glow absolute rounded-full" style={{ left: STAGE_W / 2 - 90, bottom: mouth - 80, width: 180, height: 180, background: "radial-gradient(circle, rgba(255,209,102,.95) 0%, rgba(255,209,102,.45) 38%, rgba(255,209,102,0) 70%)" }} />
      <div className="akc-shadow absolute rounded-full bg-black/15" style={{ left: STAGE_W / 2 - 54, bottom: FLOOR - 7, width: 108, height: 14 }} />
      {CONFETTI.map((p, i) => {
        const r = (p.a * Math.PI) / 180;
        return (
          <span
            key={i}
            className="akc-confetti absolute rounded-[2px]"
            style={{
              left: STAGE_W / 2 - p.w / 2, bottom: mouth, width: p.w, height: p.h, background: p.c,
              "--dx": `${(Math.cos(r) * p.d).toFixed(1)}px`, "--dy": `${(Math.sin(r) * p.d).toFixed(1)}px`, "--rot": `${i % 2 ? 260 : -220}deg`,
            }}
          />
        );
      })}
      <div className="akc-rise absolute inset-0">
        <div className="absolute" style={{ left: (STAGE_W - BODY_W) / 2, bottom: FLOOR }}>
          <GiftBody />
        </div>
        <div className="akc-lid-pop absolute" style={{ left: (STAGE_W - LID_W) / 2, bottom: FLOOR + BODY_H - 8 }}>
          <div className="akc-lid-hover">
            <GiftLid />
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Recharge popup on the session summary (phones: bottom sheet, desktop: centred dialog). The backend decides:
 * a free session just ended, or a paid one left the wallet below the dashboard limit. Once per session.
 * A gift box rises, opens, and the offer drops in: the first-recharge pack, or the pack marked Popular.
 */
export function RechargeNudge({ sessionId, astrologerName }) {
  const locale = SITE_LOCALE;
  const [nudge, setNudge] = useState(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let alive = true;
    let timer;
    let buzz;
    if (seen(sessionId)) return undefined;
    rechargeNudgeService.check(sessionId).then((n) => {
      if (!alive || !n.show) return;
      timer = setTimeout(() => {
        if (!alive) return;
        setNudge(n);
        setOpen(true);
        markSeen(sessionId);
        // A short buzz as the lid pops (phones that allow it; ignored elsewhere)
        buzz = setTimeout(() => {
          try {
            navigator.vibrate?.([35, 50, 25]);
          } catch {
            // not allowed
          }
        }, 930);
      }, OPEN_DELAY_MS);
    });
    return () => {
      alive = false;
      clearTimeout(timer);
      clearTimeout(buzz);
    };
  }, [sessionId]);

  if (!nudge) return null;
  const close = () => setOpen(false);
  const pack = nudge.pack;
  const bonus = pack ? Math.max(0, pack.creditAmount - pack.amount) : 0;
  const badge = !pack
    ? null
    : pack.offer === "first"
      ? "First recharge offer"
      : pack.offer === "festival"
        ? pack.label || "Limited offer"
        : pack.popular
          ? "Most popular"
          : "Recommended";
  const title = nudge.reason === "free" ? "Enjoyed your free chat?" : "Your wallet is running low";
  const body =
    nudge.reason === "free"
      ? `Continue your consultation${astrologerName ? ` with ${astrologerName}` : ""}. Recharge now and get your answers any time.`
      : `Only ${formatCurrency(nudge.balance, locale)} left. Recharge now so your next consultation isn't cut short.`;
  // The wallet page picks the pack with this amount
  const href = pack ? `${routes.wallet}?amount=${encodeURIComponent(pack.amount)}` : routes.wallet;

  return (
    <Modal open={open} onClose={close} className="rounded-t-[36px] sm:rounded-[32px]">
      <style>{KEYFRAMES}</style>
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-60 bg-gradient-to-b from-brand-50 to-transparent dark:from-brand-950/60" aria-hidden />
      <div className="-mt-12 flex flex-col items-center text-center">
        <GiftStage />

        <div className="akc-drop" style={{ animationDelay: "1.09s" }}>
          <h2 className="font-display text-xl font-semibold">{title}</h2>
          <p className="mt-1.5 text-sm text-muted">{body}</p>
        </div>

        {pack && (
          <div className="akc-drop relative mt-6 w-full rounded-[20px] border-2 border-brand-500 bg-brand-50 px-4 pb-3.5 pt-5 text-left dark:bg-brand-950/40" style={{ animationDelay: "1.2s" }}>
            {badge && (
              <span className="absolute -top-3 left-4 rounded-full bg-gradient-to-r from-brand-500 to-red-600 px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-white">
                {badge}
              </span>
            )}
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-muted">Pay</p>
                <p className="text-3xl font-bold">{formatCurrency(pack.amount, locale)}</p>
              </div>
              <ArrowRight className="size-5 text-muted" aria-hidden />
              <div className="text-right">
                <p className="text-xs font-medium text-muted">Get in wallet</p>
                <p className="text-3xl font-bold text-green-600 dark:text-green-400">{formatCurrency(pack.creditAmount, locale)}</p>
              </div>
            </div>
            {bonus > 0 && (
              <p className="mt-2.5 inline-flex rounded-full bg-green-600/10 px-3 py-1 text-xs font-bold text-green-700 dark:text-green-400">
                {formatCurrency(bonus, locale)} extra bonus
              </p>
            )}
          </div>
        )}

        <div className="akc-drop mt-5 flex w-full flex-col gap-1.5" style={{ animationDelay: "1.33s" }}>
          <ButtonLink href={href} variant="gold" size="lg" className="w-full rounded-2xl" onClick={close}>
            <Wallet className="size-4" aria-hidden />
            {pack ? `Recharge ${formatCurrency(pack.amount, locale)}` : "Recharge now"}
          </ButtonLink>
          {pack && (
            <ButtonLink href={routes.wallet} variant="ghost" className="w-full text-brand-700 dark:text-brand-300" onClick={close}>
              See all packs
            </ButtonLink>
          )}
          <button type="button" onClick={close} className="min-h-10 text-sm font-medium text-muted hover:text-fg">
            Maybe later
          </button>
        </div>
      </div>
    </Modal>
  );
}
