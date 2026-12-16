"use client";

import { useEffect, useState } from "react";
import { Lock, Phone, Video } from "lucide-react";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils/cn";
import { formatCurrency } from "@/lib/utils/format";
import { Modal } from "@/components/ui/Modal";

const clock = (sec) => `${Math.floor(sec / 60)}:${String(Math.max(0, Math.floor(sec % 60))).padStart(2, "0")}`;

/** On the video: "Private Audio / Video Call" with the caller's initial and a timer, while one runs in this live. */
export function PrivateCallPill({ call }) {
  const [now, setNow] = useState(() => Date.now());
  const running = call && call.stage !== "ringing";
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [running]);
  if (!running) return null;
  return (
    <div className="absolute left-3 top-20 z-10 flex flex-col items-start gap-1 sm:left-4" role="status">
      <div className="flex items-center gap-2 rounded-xl border border-white/25 bg-neutral-800/75 p-1.5 pr-3 text-white backdrop-blur">
        <span className="flex size-10 flex-col items-center justify-center rounded-lg border-2 border-amber-400 bg-amber-800/80 leading-none">
          <span className="text-sm font-bold">{call.initial}</span>
          {call.since ? <span className="text-[9px]">{clock((now - call.since) / 1000)}</span> : null}
        </span>
        {call.mode === "video" ? <Video className="size-4" aria-hidden /> : <Phone className="size-4" aria-hidden />}
      </div>
      <span className="inline-flex items-center gap-1 rounded-full bg-black/55 px-2 py-0.5 text-[11px] font-medium text-amber-300">
        <Lock className="size-3" aria-hidden /> {call.mode === "video" ? "Private Video Call" : "Private Audio Call"}
      </span>
    </div>
  );
}

/**
 * Private calls with the astrologer happen in the app (the website has no calling). The Call button shows the
 * per-minute price (offer price with the normal one struck through) and opens a short "call from the app" window.
 */
export function PrivateCallButton({ calls, astroName, locale }) {
  const [open, setOpen] = useState(false);
  if (!calls?.enabled || !calls.modes?.length) return null;
  const audio = calls.modes.find((m) => m.mode === "call") ?? calls.modes[0];
  const links = siteConfig.appLinks || {};
  const hasLink = (u) => u && u !== "#";
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex h-11 items-center gap-2 rounded-full bg-amber-400 px-5 font-semibold text-neutral-900 transition-colors hover:bg-amber-300"
        aria-haspopup="dialog"
      >
        <Phone className="size-4" aria-hidden />
        <span>{`${formatCurrency(audio.ratePerMin, locale)}/min`}</span>
        {audio.normalRate ? <span className="text-xs font-medium text-neutral-700 line-through">{`${formatCurrency(audio.normalRate, locale)}/min`}</span> : null}
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title={`Private call with ${astroName}`}>
        <div className="space-y-4">
          <p className="text-sm text-muted">
            Talk one-on-one with the astrologer while the live goes on. Private calls are available in the Astro Kaal Chakra app. Open the app, join this live and tap Call.
          </p>
          <ul className="grid grid-cols-2 gap-2">
            {calls.modes.map((m) => (
              <li key={m.mode} className="flex flex-col items-center gap-1 rounded-2xl border border-line p-3">
                {m.mode === "video" ? <Video className="size-5 text-gold-500" aria-hidden /> : <Phone className="size-5 text-gold-500" aria-hidden />}
                <span className="text-sm font-semibold">{m.mode === "video" ? "Video call" : "Audio call"}</span>
                <span className="text-sm font-semibold text-emerald-600">{`${formatCurrency(m.ratePerMin, locale)}/min`}</span>
                {m.normalRate ? <span className="text-xs text-muted line-through">{`${formatCurrency(m.normalRate, locale)}/min`}</span> : null}
              </li>
            ))}
          </ul>
          {calls.call || calls.queueCount ? (
            <p className="text-xs text-muted">{calls.call ? "Someone is on a private call right now. " : ""}Calls in the app go through one at a time.</p>
          ) : null}
          <div className={cn("flex gap-2", !hasLink(links.playStore) && !hasLink(links.appStore) && "hidden")}>
            {hasLink(links.playStore) && (
              <a href={links.playStore} target="_blank" rel="noopener noreferrer" className="flex-1 rounded-xl bg-neutral-900 px-4 py-2.5 text-center text-sm font-semibold text-white hover:bg-neutral-800">
                Get it on Google Play
              </a>
            )}
            {hasLink(links.appStore) && (
              <a href={links.appStore} target="_blank" rel="noopener noreferrer" className="flex-1 rounded-xl bg-neutral-900 px-4 py-2.5 text-center text-sm font-semibold text-white hover:bg-neutral-800">
                Download on the App Store
              </a>
            )}
          </div>
        </div>
      </Modal>
    </>
  );
}
