"use client";

import { useEffect, useState } from "react";
import { Clock } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { liveDiscount, offerLeft } from "../lib/offer";

/**
 * "20% OFF · Ends in 45 min" while the astrologer's special offer runs. Rendered after mount only (the time left
 * depends on this device's clock, so the server-rendered HTML never disagrees with it), ticks every 30 s and
 * disappears when the offer is over.
 */
export function OfferBadge({ discount, className }) {
  const [now, setNow] = useState(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, 30000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, []);
  const d = now == null ? null : liveDiscount({ discount }, now);
  if (!d) return null;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300",
        className
      )}
    >
      <Clock className="size-3" aria-hidden />
      {`${d.percent}% OFF · Ends in ${offerLeft(d.endsAt, now)}`}
    </span>
  );
}
