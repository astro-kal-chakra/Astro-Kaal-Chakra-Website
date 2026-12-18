"use client";

import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { CheckCircle2, Sparkles, X } from "lucide-react";
import { sessionService } from "@/lib/api/services/session.service";
import { tarotImage, tarotService } from "@/lib/api/services/tarot.service";
import { cn } from "@/lib/utils/cn";
import { SITE_LOCALE } from "@/config/locale";

const DECK_SIZE = 78;
const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
export const roman = (i) => ROMAN[i] || String(i + 1);
const L = (x) => (x ? (SITE_LOCALE === "hi" ? x.hi || x.en : x.en) : "");
const cardsWord = (n) => (n === 1 ? "1 card" : `${n} cards`);

/** The back of a card: night sky, gold frame and a star. */
export function CardBack({ className, selected }) {
  return (
    <span
      aria-hidden
      className={cn(
        "relative flex aspect-[240/416] items-center justify-center rounded-md border bg-gradient-to-br shadow-sm",
        selected ? "border-2 border-amber-400 from-orange-800 to-orange-950" : "border-amber-400/80 from-indigo-800 to-indigo-950",
        className
      )}
    >
      <span className="absolute inset-[3px] rounded-[4px] border border-amber-300/40" />
      <Sparkles className="size-[38%] text-amber-200/90" />
    </span>
  );
}

const TarotContext = createContext(null);
/** Opens the picker / viewer from a chat bubble (null outside a TarotProvider). */
export const useTarot = () => useContext(TarotContext);

/** Holds the picker and the viewer for one session screen. */
export function TarotProvider({ astro, children }) {
  const [picker, setPicker] = useState(null); // { requestId, count }
  const [viewer, setViewer] = useState(null); // { requestId, cards }
  const value = useMemo(() => ({ openPicker: (requestId, count) => setPicker({ requestId, count }), openViewer: (requestId, cards) => setViewer({ requestId, cards }) }), []);
  return (
    <TarotContext.Provider value={value}>
      {children}
      {picker && <TarotPicker requestId={picker.requestId} count={picker.count} astro={astro} onClose={() => setPicker(null)} />}
      {viewer && <TarotViewer requestId={viewer.requestId} cards={viewer.cards} onClose={() => setViewer(null)} />}
    </TarotContext.Provider>
  );
}

/** Chat: the astrologer asked for N cards (button to pick), or it is done / withdrawn. */
export function TarotRequestCard({ tarot, astro }) {
  const ctx = useTarot();
  const status = tarot.status || "waiting";
  return (
    <div className="w-72 max-w-full space-y-3 rounded-2xl border-2 border-amber-400 bg-surface p-3 text-fg shadow-sm">
      <div className="flex items-center gap-3">
        <span className="flex shrink-0">
          {[0, 1, 2].map((i) => (
            <CardBack key={i} className={cn("w-6", i && "-ml-3")} />
          ))}
        </span>
        <div className="min-w-0">
          <p className="font-semibold leading-snug">{`${astro} asked you to pick ${cardsWord(tarot.count)}`}</p>
          <p className="text-xs text-muted">
            {status === "waiting" ? "Focus on your question, then pick the cards that call you." : status === "picked" ? "You picked your cards" : "The astrologer withdrew this request"}
          </p>
        </div>
      </div>
      {status === "waiting" ? (
        <button
          type="button"
          onClick={() => ctx?.openPicker(tarot.requestId, tarot.count)}
          className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-full bg-amber-400 font-semibold text-neutral-900 hover:bg-amber-300"
        >
          <Sparkles className="size-4" aria-hidden /> {`Pick ${cardsWord(tarot.count)}`}
        </button>
      ) : status === "picked" ? (
        <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-600">
          <CheckCircle2 className="size-4" aria-hidden /> Sent to your astrologer
        </p>
      ) : null}
    </div>
  );
}

/** Chat: the cards this user picked; click to see them big. */
export function TarotResultCard({ tarot }) {
  const ctx = useTarot();
  const cards = tarot.cards || [];
  return (
    <button type="button" onClick={() => ctx?.openViewer(tarot.requestId, cards)} className="block space-y-2 text-left" aria-label="Your selected cards, open">
      <span className="flex gap-1">
        {cards.slice(0, 5).map((c) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={c.key} src={tarotImage(c.key)} alt="" className="h-[70px] w-10 rounded object-cover" />
        ))}
        {cards.length > 5 && <span className="flex h-[70px] w-10 items-center justify-center rounded bg-white/20 text-xs font-bold">{`+${cards.length - 5}`}</span>}
      </span>
      <span className="flex justify-between gap-3 font-semibold">
        Your selected cards <span className="text-xs font-semibold opacity-80">Click to see</span>
      </span>
      {cards.map((c, i) => (
        <span key={c.key} className="block text-sm">{`${roman(i)}. ${L(c.name)}`}</span>
      ))}
    </button>
  );
}

/** Full screen: the deck of 78 face down. Pick exactly N (click again to put one back), then Done; they turn face up. */
export function TarotPicker({ requestId, count, astro, onClose }) {
  const [picks, setPicks] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [shuffling, setShuffling] = useState(true);
  const [flipped, setFlipped] = useState(false);

  // The shuffle runs once (the session screen re-renders every second: it must not restart it)
  useEffect(() => {
    const t = setTimeout(() => setShuffling(false), 1100);
    return () => clearTimeout(t);
  }, []);
  // Escape closes (not while the cards are being sent); latest props through a ref
  const closeRef = useRef({ busy, onClose });
  useEffect(() => {
    closeRef.current = { busy, onClose };
  });
  useEffect(() => {
    const esc = (e) => e.key === "Escape" && !closeRef.current.busy && closeRef.current.onClose();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, []);
  useEffect(() => {
    if (!result) return;
    const t = setTimeout(() => setFlipped(true), 80);
    return () => clearTimeout(t);
  }, [result]);

  const toggle = (pos) => {
    if (busy || result) return;
    setError("");
    setPicks((cur) => (cur.includes(pos) ? cur.filter((p) => p !== pos) : cur.length >= count ? cur : [...cur, pos]));
  };
  const done = async () => {
    if (picks.length !== count) return;
    setBusy(true);
    setError("");
    try {
      const r = await tarotService.pick(requestId, picks);
      setResult(r.cards || []);
    } catch (e) {
      setError(
        e?.code === "TAROT_REQUEST_CANCELLED" ? "Your astrologer withdrew this request."
          : e?.code === "SESSION_NOT_ACTIVE" ? "This session has ended."
            : e?.message || "Could not send your cards. Check your internet and try again."
      );
    } finally {
      setBusy(false);
    }
  };
  const left = count - picks.length;

  return (
    <div role="dialog" aria-modal="true" aria-label={result ? "Your cards" : `Pick ${cardsWord(count)}`} className="fixed inset-0 z-50 flex flex-col bg-gradient-to-b from-[#1B1233] to-[#0E0A1C] text-white">
      <div className="flex items-start gap-3 px-4 pb-2 pt-4 sm:px-8">
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-xl font-semibold">{result ? "Your cards" : `Pick ${cardsWord(count)}`}</h2>
          <p className="text-sm text-white/70">{result ? `Sent to ${astro}. They will read them for you.` : "Take a breath, think of your question, and click the cards that call you."}</p>
        </div>
        <button type="button" onClick={() => !busy && onClose()} aria-label="Close" className="rounded-full bg-white/15 p-2 hover:bg-white/25">
          <X className="size-5" />
        </button>
      </div>

      {result ? (
        <div className="flex-1 overflow-y-auto px-4 pb-6 sm:px-8">
          <ul className="mx-auto grid max-w-3xl gap-4 sm:grid-cols-2">
            {result.map((c, i) => (
              <li key={c.key} className="flex items-center gap-4">
                <span className="relative h-[166px] w-24 shrink-0 [perspective:800px]">
                  <span className="absolute inset-0 transition-transform duration-500 [transform-style:preserve-3d]" style={{ transform: flipped ? "rotateY(180deg)" : "none", transitionDelay: `${i * 220}ms` }}>
                    <span className="absolute inset-0 [backface-visibility:hidden]"><CardBack className="w-24" /></span>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={tarotImage(c.key)} alt={L(c.name)} className="absolute inset-0 h-full w-full rounded-md border border-amber-400 object-cover [backface-visibility:hidden] [transform:rotateY(180deg)]" />
                  </span>
                </span>
                <span>
                  <span className="block text-xs font-bold text-amber-300">{roman(i)}</span>
                  <span className="block text-lg font-semibold">{L(c.name)}</span>
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-6 flex justify-center">
            <button type="button" onClick={onClose} className="h-11 rounded-full bg-amber-400 px-6 font-semibold text-neutral-900 hover:bg-amber-300">Back to the session</button>
          </div>
        </div>
      ) : shuffling ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-6" role="status">
          <div className="relative h-40 w-24">
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className="absolute inset-0 animate-pulse" style={{ transform: `translateX(${(i % 2 ? 1 : -1) * (10 + i * 8)}px) rotate(${(i % 2 ? 1 : -1) * (5 + i * 3)}deg)`, animationDelay: `${i * 120}ms` }}>
                <CardBack className="w-24" />
              </span>
            ))}
          </div>
          <p className="text-white/80">Shuffling the deck…</p>
        </div>
      ) : (
        <>
          <div className="flex-1 overflow-y-auto px-4 py-3 sm:px-8">
            <ul className="mx-auto grid max-w-4xl grid-cols-6 gap-2 sm:grid-cols-10 sm:gap-3">
              {Array.from({ length: DECK_SIZE }, (_, pos) => {
                const order = picks.indexOf(pos) + 1;
                return (
                  <li key={pos}>
                    <button
                      type="button"
                      onClick={() => toggle(pos)}
                      aria-pressed={order > 0}
                      aria-label={order ? `Card ${pos + 1}, picked ${order}` : `Card ${pos + 1}`}
                      className={cn("relative block w-full transition-transform duration-200", order ? "-translate-y-1.5 scale-105" : "hover:-translate-y-0.5")}
                    >
                      <CardBack className="w-full" selected={order > 0} />
                      {order > 0 && (
                        <span className="absolute -right-1.5 -top-1.5 flex size-5 items-center justify-center rounded-full border border-neutral-900 bg-amber-400 text-[11px] font-bold text-neutral-900">{order}</span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
          <div className="border-t border-white/20 px-4 py-3 sm:px-8">
            <div className="mx-auto flex max-w-4xl items-center gap-3">
              <p className="flex-1 font-semibold" aria-live="polite">{left > 0 ? `${picks.length} of ${count} picked · pick ${left} more` : `All ${cardsWord(count)} picked`}</p>
              <button type="button" onClick={done} disabled={left !== 0 || busy} className="h-11 min-w-28 rounded-full bg-amber-400 px-6 font-semibold text-neutral-900 hover:bg-amber-300 disabled:opacity-50">
                {busy ? "Sending…" : "Done"}
              </button>
            </div>
            {error && <p className="mt-2 text-center text-sm text-red-300" role="alert">{error}</p>}
          </div>
        </>
      )}
    </div>
  );
}

/** The picked cards big, in order, with their meanings. */
export function TarotViewer({ requestId, cards, onClose }) {
  const [full, setFull] = useState(null);
  useEffect(() => {
    let live = true;
    tarotService.get(requestId).then((r) => live && r?.cards?.length && setFull(r.cards), () => {});
    return () => {
      live = false;
    };
  }, [requestId]);
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });
  useEffect(() => {
    const esc = (e) => e.key === "Escape" && closeRef.current();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, []);
  const list = full || cards || [];
  return (
    <div role="dialog" aria-modal="true" aria-label="Your selected cards" className="fixed inset-0 z-50 flex flex-col bg-gradient-to-b from-[#1B1233] to-[#0E0A1C] text-white">
      <div className="flex items-center gap-3 px-4 pb-2 pt-4 sm:px-8">
        <h2 className="flex-1 font-display text-xl font-semibold">Your selected cards</h2>
        <button type="button" onClick={onClose} aria-label="Close" className="rounded-full bg-white/15 p-2 hover:bg-white/25">
          <X className="size-5" />
        </button>
      </div>
      <ul className="mx-auto w-full max-w-3xl flex-1 space-y-5 overflow-y-auto px-4 pb-8 sm:px-8">
        {list.map((c, i) => (
          <li key={c.key} className="flex gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={tarotImage(c.key)} alt={L(c.name)} className="h-[190px] w-[110px] shrink-0 rounded-lg border border-amber-400 object-cover" />
            <div className="space-y-1">
              <p className="text-xs font-bold text-amber-300">{roman(i)}</p>
              <p className="text-lg font-semibold">{L(c.name)}</p>
              {c.meaning && <p className="text-sm text-white/80">{L(c.meaning)}</p>}
            </div>
          </li>
        ))}
        <li className="pt-2 text-center text-xs text-white/60">Your astrologer reads these cards for you in the session.</li>
      </ul>
    </div>
  );
}

/**
 * Calls (no chat on screen): when the astrologer asks for cards a card pops up over the call; the picker opens over
 * it. `subscribe(event, handler)` is the session transport (socket or mock).
 */
export function TarotCallPrompt({ sessionId, astro, useEvent, transport }) {
  const [ask, setAsk] = useState(null);
  const [picking, setPicking] = useState(null);
  // A request already waiting when the call screen opened
  useEffect(() => {
    let live = true;
    sessionService.getMessages(sessionId).then(
      (list) => {
        const waiting = [...(list || [])].reverse().find((m) => m.type === "tarot" && m.tarot?.kind === "request" && (m.tarot.status || "waiting") === "waiting");
        if (live && waiting) setAsk((cur) => cur || { requestId: waiting.tarot.requestId, count: waiting.tarot.count });
      },
      () => {}
    );
    return () => {
      live = false;
    };
  }, [sessionId]);
  useEvent(transport, "chat:message", ({ sessionId: sid, message }) => {
    if (sid !== sessionId || message?.type !== "tarot" || !message.tarot) return;
    if (message.tarot.kind === "request") setAsk({ requestId: message.tarot.requestId, count: message.tarot.count });
    else setAsk((cur) => (cur?.requestId === message.tarot.requestId ? null : cur));
  });
  useEvent(transport, "tarot:request", (p) => {
    if (p?.sessionId !== sessionId || p.status === "waiting") return;
    setAsk((cur) => (cur?.requestId === p.requestId ? null : cur));
    if (p.status === "cancelled") setPicking((cur) => (cur?.requestId === p.requestId ? null : cur));
  });
  return (
    <>
      {ask && !picking && (
        <div role="alertdialog" aria-label="Tarot cards" className="fixed inset-x-3 bottom-28 z-40 mx-auto max-w-md space-y-3 rounded-2xl border-2 border-amber-400 bg-[#140C28]/95 p-4 text-white shadow-xl sm:bottom-32">
          <div className="flex items-center gap-3">
            <span className="flex">
              {[0, 1, 2].map((i) => (
                <CardBack key={i} className={cn("w-6", i && "-ml-3")} />
              ))}
            </span>
            <p className="font-semibold">{`${astro} asked you to pick ${cardsWord(ask.count)}`}</p>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => setAsk(null)} className="h-10 rounded-full border border-white/40 px-4 font-semibold hover:bg-white/10">Later</button>
            <button type="button" onClick={() => setPicking(ask)} className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-full bg-amber-400 font-semibold text-neutral-900 hover:bg-amber-300">
              <Sparkles className="size-4" aria-hidden /> {`Pick ${cardsWord(ask.count)}`}
            </button>
          </div>
        </div>
      )}
      {picking && (
        <TarotPicker
          requestId={picking.requestId}
          count={picking.count}
          astro={astro}
          onClose={() => {
            setPicking(null);
          }}
        />
      )}
    </>
  );
}
