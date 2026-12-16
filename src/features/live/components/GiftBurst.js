"use client";

import { useEffect, useRef } from "react";

const SPARKS = ["✨", "🌸", "⭐", "✨", "🌸", "⭐", "✨", "🌸"];

/**
 * A gift shown big in the middle of the video stage (one at a time), with a ring of sparks and
 * "<name> sent <gift>", then calls onDone. Web Animations API, so no global CSS is needed.
 */
export function GiftBurst({ burst, onDone }) {
  const ref = useRef(null);
  const sparks = useRef([]);

  useEffect(() => {
    const el = ref.current;
    if (!el || !burst) return;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const main = el.animate(
      reduced
        ? [{ opacity: 0 }, { opacity: 1, offset: 0.15 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }]
        : [
            { transform: "scale(0.2)", opacity: 0 },
            { transform: "scale(1.25)", opacity: 1, offset: 0.12 },
            { transform: "scale(1)", opacity: 1, offset: 0.22 },
            { transform: "scale(1)", opacity: 1, offset: 0.8 },
            { transform: "scale(0.85)", opacity: 0 },
          ],
      { duration: reduced ? 1600 : 2400, easing: "ease-out", fill: "forwards" }
    );
    const sparkAnims = reduced
      ? []
      : sparks.current.filter(Boolean).map((s, i) => {
          const ang = (i / SPARKS.length) * Math.PI * 2;
          return s.animate(
            [
              { transform: "translate(0,0)", opacity: 0 },
              { transform: "translate(0,0)", opacity: 1, offset: 0.15 },
              { transform: `translate(${Math.cos(ang) * 150}px, ${Math.sin(ang) * 150}px)`, opacity: 1, offset: 0.6 },
              { transform: `translate(${Math.cos(ang) * 170}px, ${Math.sin(ang) * 170}px)`, opacity: 0 },
            ],
            { duration: 2000, easing: "ease-out", fill: "forwards" }
          );
        });
    main.onfinish = () => onDone(burst.id);
    return () => {
      main.cancel();
      sparkAnims.forEach((a) => a.cancel());
    };
  }, [burst, onDone]);

  if (!burst) return null;
  return (
    <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center" aria-hidden>
      {SPARKS.map((s, i) => (
        <span key={i} ref={(n) => (sparks.current[i] = n)} className="absolute text-xl opacity-0">
          {s}
        </span>
      ))}
      <div ref={ref} className="flex flex-col items-center opacity-0">
        {burst.iconUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={burst.iconUrl} alt="" className="size-36 object-contain drop-shadow-[0_6px_20px_rgb(0_0_0/0.45)]" />
        ) : (
          <span className="text-[120px] leading-none drop-shadow-[0_6px_20px_rgb(0_0_0/0.45)]">{burst.emoji}</span>
        )}
        <span className="mt-2 max-w-[280px] truncate rounded-full bg-black/55 px-4 py-1.5 text-sm font-semibold text-white">{`${burst.from} sent ${burst.name}`}</span>
      </div>
    </div>
  );
}
