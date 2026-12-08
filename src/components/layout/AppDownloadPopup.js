"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import Image from "next/image";
import { Apple, BellRing, Gift, ShieldCheck, Wallet, X } from "lucide-react";
import { routes } from "@/config/routes";
import { siteConfig } from "@/config/site";
import { ChakraGlyph } from "@/components/ui/ChakraDial";
import { storeLinks } from "./AppStoreButtons";

/* Timing: change here. Every page load (a refresh too) shows it up to 3 times:
   5 s after landing, again 12 s after the 1st close, again 15 s after the 2nd close, then not again until the
   next page load. Tapping a store button counts as a close (the store opens in a new tab). */
const DELAYS = [5000, 12000, 15000]; // before the 1st, 2nd and 3rd time

// Pages where a popup would get in the way (signing in, paying, account deletion, astrologers joining).
const HIDE_ON = [routes.login, routes.onboarding, "/wallet/payment", routes.astrologerDeleteAccount, routes.customerDeleteAccount, routes.becomeAstrologer];

/** This page load's schedule, kept in memory only: page changes inside the site keep it, a refresh starts again. */
const schedule = { count: 0, nextAt: 0 };

const platform = () => {
  const ua = navigator.userAgent;
  if (/android/i.test(ua)) return "android";
  if (/iphone|ipad|ipod/i.test(ua) || (/macintosh/i.test(ua) && navigator.maxTouchPoints > 1)) return "ios";
  return "desktop";
};

/** Google Play's four-colour mark (drawn inline, no extra request). */
function PlayMark({ className }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path fill="#00d7fe" d="M3.6 1.8 13.4 12 3.6 22.2c-.4-.2-.6-.6-.6-1.1V2.9c0-.5.2-.9.6-1.1Z" />
      <path fill="#ffce00" d="m16.8 8.6-3.4 3.4 3.4 3.4 3.8-2.2c.9-.5.9-1.9 0-2.4l-3.8-2.2Z" />
      <path fill="#ff3a44" d="M13.4 12 3.6 22.2c.4.2.9.2 1.4-.1l11.8-6.7-3.4-3.4Z" />
      <path fill="#00f076" d="M13.4 12 16.8 8.6 5 1.9c-.5-.3-1-.3-1.4-.1L13.4 12Z" />
    </svg>
  );
}

function StoreBadge({ href, store, onOpen }) {
  const play = store === "play";
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener"
      onClick={onOpen}
      className="group inline-flex min-w-0 flex-1 items-center gap-2 rounded-2xl bg-neutral-950 px-3 py-2.5 text-white sm:min-w-[10.5rem] sm:flex-none sm:gap-3 sm:px-4 shadow-lg shadow-neutral-950/20 ring-1 ring-white/10 transition hover:-translate-y-0.5 hover:bg-neutral-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200"
    >
      {play ? <PlayMark className="size-6 shrink-0 sm:size-7" /> : <Apple className="size-6 shrink-0 fill-current sm:size-7" aria-hidden />}
      <span className="text-left leading-tight">
        <span className="block whitespace-nowrap text-[9px] font-medium uppercase tracking-wide opacity-80 sm:text-[10px] sm:tracking-wider">{play ? "Get it on" : "Download on the"}</span>
        <span className="block whitespace-nowrap text-[15px] font-semibold sm:text-base">{play ? "Google Play" : "App Store"}</span>
      </span>
    </a>
  );
}

/** The app's home screen, drawn small inside the phone. */
function PhoneScreen() {
  const rows = [
    ["Acharya ji", "Vedic · Tarot", "bg-amber-200"],
    ["Pandit ji", "Kundli · Vastu", "bg-orange-200"],
    ["Guru ji", "Numerology", "bg-rose-200"],
  ];
  return (
    <div className="flex h-full flex-col overflow-hidden bg-[#fff8f1] px-2.5 pb-2 pt-6 text-neutral-900">
      <div className="flex items-center gap-1.5">
        <Image src="/images/logo-mark.png" alt="" width={18} height={18} className="rounded-md" />
        <span className="text-[10px] font-bold">{siteConfig.name}</span>
      </div>
      <div className="relative mt-2.5 overflow-hidden rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 p-2 text-white">
        <ChakraGlyph className="absolute -right-3 -top-3 size-14 text-white/20" />
        <p className="text-[7.5px] uppercase tracking-wider opacity-85">Talk to an astrologer</p>
        <p className="mt-0.5 text-[10.5px] font-semibold leading-tight">Chat, call or video, anytime</p>
      </div>
      <p className="mt-2.5 text-[7.5px] font-semibold uppercase tracking-wider text-neutral-500">Online now</p>
      <ul className="mt-1 space-y-1.5">
        {rows.map(([n, sub, c]) => (
          <li key={n} className="flex items-center gap-1.5 rounded-lg bg-white p-1.5 shadow-sm">
            <span className={`relative size-5 shrink-0 rounded-full ${c}`}>
              <span className="absolute -bottom-0.5 -right-0.5 size-1.5 rounded-full border border-white bg-online" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[8.5px] font-semibold leading-tight">{n}</span>
              <span className="block text-[7px] text-neutral-500">{sub}</span>
            </span>
            <span className="rounded-full bg-brand-500 px-1.5 py-0.5 text-[7px] font-semibold text-white">Chat</span>
          </li>
        ))}
      </ul>
      {/* bottom tab bar */}
      <div className="mt-auto flex justify-around rounded-xl bg-white py-1.5 shadow-sm">
        {["bg-brand-500", "bg-neutral-300", "bg-neutral-300", "bg-neutral-300"].map((c, i) => (
          <span key={i} className={`size-2.5 rounded-full ${c}`} />
        ))}
      </div>
    </div>
  );
}

/**
 * A real hand holding a phone (photo: Pexels #8217475, free licence, background removed; public/images/app-hand.webp,
 * 1030 × 1466) with the app's home screen laid exactly over the blank screen. Drawn at a fixed 323 × 460 and
 * scaled by the parent with a CSS transform. `notify` shows the "astrologer accepted" push sliding in.
 */
const HAND_W = 323;
const HAND_H = 460;
// The phone's screen inside the photo, in % of the photo
const SCREEN = { left: 12.14, top: 3.14, width: 38.93, height: 58.94 };
const SCREEN_W = (HAND_W * SCREEN.width) / 100; // ≈ 126 px
const DESIGN_W = 168; // PhoneScreen is laid out at 168 px wide, then scaled to the screen

function HandWithPhone({ className, notify = true }) {
  const k = SCREEN_W / DESIGN_W;
  return (
    <div className={`relative ${className || ""}`} style={{ width: HAND_W, height: HAND_H }} aria-hidden>
      <style>{`@keyframes app-notify{0%,8%{opacity:0;transform:translateY(-14px)}16%,70%{opacity:1;transform:none}80%,100%{opacity:0;transform:translateY(-14px)}}`}</style>
      <Image src="/images/app-hand.webp" alt="" width={HAND_W} height={HAND_H} loading="eager" className="absolute inset-0 size-full select-none drop-shadow-[0_24px_30px_rgba(67,20,7,0.35)]" draggable={false} />
      <div
        className="absolute overflow-hidden"
        style={{ left: `${SCREEN.left}%`, top: `${SCREEN.top}%`, width: `${SCREEN.width}%`, height: `${SCREEN.height}%`, borderRadius: "9% / 4.2%" }}
      >
        <div className="relative origin-top-left" style={{ width: DESIGN_W, height: `${100 / k}%`, transform: `scale(${k})` }}>
          <PhoneScreen />
          {/* notch, as on the phone in the photo */}
          <span className="absolute left-1/2 top-0 h-[18px] w-[64px] -translate-x-1/2 rounded-b-2xl bg-neutral-950" />
          {notify && (
            <div className="absolute inset-x-1.5 top-6 z-10 flex items-center gap-1.5 rounded-xl bg-white/95 p-1.5 shadow-lg shadow-black/20 ring-1 ring-black/5 motion-safe:animate-[app-notify_6s_ease-in-out_infinite]">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-lg bg-brand-500 text-white">
                <BellRing className="size-3" />
              </span>
              <span className="min-w-0 leading-tight text-neutral-900">
                <span className="block text-[8.5px] font-bold">Acharya ji accepted</span>
                <span className="block text-[7.5px] text-neutral-500">Your chat is starting now</span>
              </span>
            </div>
          )}
        </div>
        {/* soft glass reflection */}
        <span className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-transparent via-transparent to-white/25" />
      </div>
    </div>
  );
}

/**
 * "Get the app" popup: a few seconds after a visitor lands on the website. About 70vw × 60vh on tablets and
 * desktops, a centred card on phones. Shows the Google Play button, and the App Store button only when that
 * link is set (dashboard → Settings → User app). Nothing shows while no store link is set, and an iPhone
 * visitor only sees it when there is an App Store link. Up to 3 times per page load (see DELAYS).
 */
export function AppDownloadPopup({ appLinks, freeChat }) {
  const ref = useRef(null);
  const [open, setOpen] = useState(false);
  const [round, setRound] = useState(0); // bumps on each close, to schedule the next time
  const pathname = usePathname() || "";
  const hidden = HIDE_ON.some((p) => pathname === p || pathname.startsWith(`${p}/`));
  const { playStore, appStore } = storeLinks(appLinks);

  useEffect(() => {
    if (hidden || (!playStore && !appStore)) return;
    const p = platform();
    if (p === "ios" && !appStore) return; // a Google Play button is no use on an iPhone
    if (p === "android" && !playStore) return;
    if (schedule.count >= DELAYS.length) return; // shown 3 times on this page load
    if (!schedule.nextAt) schedule.nextAt = Date.now() + DELAYS[schedule.count];
    const t = setTimeout(() => {
      schedule.count += 1;
      schedule.nextAt = 0;
      setOpen(true);
    }, Math.max(0, schedule.nextAt - Date.now()));
    return () => clearTimeout(t);
  }, [hidden, playStore, appStore, round]);

  // Moved to a page where it shouldn't be (e.g. tapped Login behind it): take it off the screen there.
  const shown = open && !hidden;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (shown && !el.open) {
      el.showModal();
      // Start focus on the message, not on the close button (no focus ring on open; Tab still reaches every button)
      el.querySelector("[data-autofocus]")?.focus({ preventScroll: true });
    }
    if (!shown && el.open) el.close();
  }, [shown]);

  const close = () => {
    setOpen(false);
    setRound((r) => r + 1); // next time: 12 s after the 1st close, 15 s after the 2nd, none after the 3rd
  };
  // Store button: the link opens in a new tab (the <a> does that); the popup closes and the schedule goes on.
  const opened = close;

  if (!playStore && !appStore) return null;

  const perks = [
    freeChat?.enabled && { icon: Gift, text: `First ${freeChat.minutes}-minute chat free for new users` },
    { icon: BellRing, text: "A ping the moment your astrologer accepts" },
    { icon: Wallet, text: "One account and wallet on the app and the website" },
    { icon: ShieldCheck, text: "Verified astrologers, private conversations" },
  ].filter(Boolean);

  return (
    <dialog
      ref={ref}
      aria-labelledby="app-popup-title"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
      className={[
        "m-auto max-h-[88dvh] w-[92vw] max-w-none overflow-hidden rounded-3xl border border-line bg-surface p-0 text-fg shadow-2xl",
        "backdrop:bg-black/55 backdrop:backdrop-blur-sm open:animate-dialog-in",
        // tablet / desktop: about 70vw × 60vh, kept readable on very large or short screens
        "sm:h-[60vh] sm:max-h-[44rem] sm:min-h-[30rem] sm:w-[70vw] sm:max-w-[68rem]",
      ].join(" ")}
    >
      {shown && (
        <div className="relative flex h-full flex-col sm:flex-row">
          <button
            type="button"
            onClick={close}
            aria-label="Close"
            className="absolute right-3 top-3 z-20 rounded-full bg-black/25 p-2 text-white backdrop-blur transition hover:bg-black/40 sm:bg-surface-muted sm:text-muted sm:hover:bg-line sm:hover:text-fg"
          >
            <X className="size-5" />
          </button>

          {/* Saffron panel: a real hand holding the phone with our app on it, on a turning chakra (a header strip on phones) */}
          <div className="relative flex h-48 shrink-0 items-center justify-center overflow-hidden bg-gradient-to-br from-brand-400 via-brand-500 to-brand-700 sm:h-auto sm:w-[44%]">
            <ChakraGlyph className="pointer-events-none absolute size-[26rem] text-white/15 motion-safe:animate-orbit sm:size-[34rem]" />
            <ChakraGlyph className="pointer-events-none absolute -left-10 -top-10 size-40 text-white/10 motion-safe:animate-orbit-reverse" />
            <span className="pointer-events-none absolute right-8 top-10 size-1.5 rounded-full bg-white/80 motion-safe:animate-twinkle" />
            <span className="pointer-events-none absolute bottom-12 left-10 size-1 rounded-full bg-white/70 motion-safe:animate-twinkle [animation-delay:1.2s]" />
            <span className="pointer-events-none absolute bottom-8 right-14 size-1.5 rounded-full bg-white/60 motion-safe:animate-twinkle [animation-delay:2.1s]" />
            {/* tablet / desktop: the hand comes in from the bottom-right corner */}
            <div className="absolute bottom-0 right-0 hidden sm:block">
              <HandWithPhone className="origin-bottom-right scale-90 [@media(min-height:820px)]:scale-100 [@media(min-height:1000px)]:scale-110" />
            </div>
            {/* phones: name on the left, a small hand-held phone on the right */}
            <div className="relative flex w-full items-center justify-between gap-2 self-stretch pl-5 pr-[150px] sm:hidden">
              <div className="text-white">
                <Image src="/images/logo-mark.png" alt="" width={44} height={44} className="mb-2 rounded-xl bg-white/95 p-1 shadow-lg" />
                <p className="font-display text-xl leading-tight">{siteConfig.name}</p>
                <p className="mt-0.5 text-sm text-white/90" lang="hi">भाग्य की बात, अब हथेली पर</p>
              </div>
              {/* the hand sits flush in the header's bottom-right corner, so the arm runs off the edge */}
              <div className="absolute bottom-0 right-0 h-48 w-[136px] overflow-hidden">
                <div className="absolute bottom-0 right-0">
                  <HandWithPhone notify={false} className="origin-bottom-right scale-[0.38]" />
                </div>
              </div>
            </div>
          </div>

          {/* Message + store buttons (my-auto: centred, but scrolls from the top if a small screen needs it).
              Short screens (laptops at 640-760 px tall) get a tighter layout so everything fits. */}
          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-5 py-6 sm:px-10 sm:py-8 lg:px-12 [@media(max-height:760px)]:sm:py-5">
            <div data-autofocus tabIndex={-1} className="my-auto flex flex-col outline-none">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-brand-600 dark:text-gold-400">
              <ChakraGlyph className="size-3.5 motion-safe:animate-orbit-fast" /> The {siteConfig.name} app
            </p>
            <h2 id="app-popup-title" className="mt-2 font-display text-[1.65rem] leading-tight text-fg sm:text-3xl lg:text-[2.1rem] [@media(max-height:760px)]:lg:text-3xl">
              Your stars, in the <span className="text-brand-600 dark:text-gold-400">palm of your hand</span>
            </h2>
            <p className="mt-1 hidden text-base text-brand-700/90 sm:block dark:text-gold-300/90" lang="hi">
              भाग्य की बात, अब आपकी हथेली पर
            </p>
            <p className="mt-2 hidden max-w-md text-sm text-muted sm:block sm:text-base [@media(max-height:860px)]:sm:hidden">Talk to verified Vedic astrologers by chat, call or video, wherever life takes you. Your answers are always one tap away.</p>

            <ul className="mt-4 grid gap-2.5 sm:mt-5 lg:grid-cols-2 lg:gap-x-4 [@media(max-height:760px)]:sm:mt-3 [@media(max-height:760px)]:sm:gap-y-1.5">
              {perks.map(({ icon: Icon, text }) => (
                <li key={text} className="flex items-center gap-3 text-sm leading-snug text-fg">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-950 dark:text-gold-400">
                    <Icon className="size-4" aria-hidden />
                  </span>
                  {text}
                </li>
              ))}
            </ul>

            <div className="mt-5 flex gap-2.5 sm:mt-6 sm:flex-wrap sm:gap-3 [@media(max-height:760px)]:sm:mt-4">
              {playStore && <StoreBadge href={playStore} store="play" onOpen={opened} />}
              {appStore && <StoreBadge href={appStore} store="apple" onOpen={opened} />}
            </div>

            <button type="button" onClick={close} className="mt-4 self-start text-sm font-medium [@media(max-height:760px)]:sm:mt-2 text-muted underline-offset-4 transition hover:text-fg hover:underline">
              Continue on the website
            </button>
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
}
