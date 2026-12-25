"use client";

import { Clock, HandHeart, Sparkles, Star, Users } from "lucide-react";
import { routes } from "@/config/routes";
import { SITE_LOCALE } from "@/config/locale";
import { cn } from "@/lib/utils/cn";
import { formatCurrency } from "@/lib/utils/format";
import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { Skeleton } from "@/components/ui/Skeleton";
import { doshaShort } from "../lib/remedyStore";

/** Remedy picture (team uploads on any host), or a soft placeholder. */
export function RemedyImage({ src, alt = "", className }) {
  if (!src) {
    return (
      <div className={cn("flex items-center justify-center bg-gradient-to-br from-brand-100 to-gold-100 text-brand-600 dark:from-brand-900 dark:to-brand-800 dark:text-gold-300", className)} aria-hidden>
        <HandHeart className="size-10" />
      </div>
    );
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} loading="lazy" className={cn("object-cover", className)} />;
}

/** "₹800 ₹1,000 20% off" */
export function PriceLine({ net, normal, discountPercent, from = false, className }) {
  const locale = SITE_LOCALE;
  if (net == null) return <span className={cn("text-sm text-muted", className)}>No expert available yet</span>;
  return (
    <span className={cn("flex flex-wrap items-baseline gap-x-2", className)}>
      {from && <span className="text-xs text-muted">From</span>}
      <span className="font-semibold tabular-nums text-fg">{formatCurrency(net, locale)}</span>
      {normal ? <span className="text-xs tabular-nums text-muted line-through">{formatCurrency(normal, locale)}</span> : null}
      {discountPercent > 0 && <span className="text-xs font-semibold text-green-700 dark:text-green-400">{`${discountPercent}% off`}</span>}
    </span>
  );
}

/** Catalogue card: picture, title, rating, duration, experts, starting price. */
export function RemedyCard({ remedy: r, className }) {
  return (
    <LocaleLink href={routes.remedyDetail(r.slug)} className={cn("group block h-full", className)} data-remedy-card={r.slug}>
      <Card interactive className="flex h-full flex-col overflow-hidden">
        <div className="relative aspect-[4/3] overflow-hidden">
          <RemedyImage src={r.image} alt={r.title} className="size-full transition-transform duration-500 group-hover:scale-105" />
          {r.discountPercent > 0 && (
            <span className="absolute left-3 top-3 rounded-full bg-green-600 px-2 py-0.5 text-xs font-semibold text-white">{`Up to ${r.discountPercent}% off`}</span>
          )}
        </div>
        <div className="flex flex-1 flex-col p-4">
          {r.category?.name && <p className="text-xs font-medium uppercase tracking-wide text-accent">{r.category.name}</p>}
          <h3 className="mt-1 line-clamp-2 font-semibold leading-snug">{r.title}</h3>
          <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
            {r.ratingCount > 0 && (
              <span className="inline-flex items-center gap-1">
                <Star className="size-3.5 fill-gold-500 text-gold-500" aria-hidden /> {`${r.rating} (${r.ratingCount})`}
              </span>
            )}
            <span className="inline-flex items-center gap-1">
              <Clock className="size-3.5" aria-hidden /> {`${r.durationMinutes} min`}
            </span>
            {r.experts > 0 && (
              <span className="inline-flex items-center gap-1">
                <Users className="size-3.5" aria-hidden /> {`${r.experts} expert${r.experts === 1 ? "" : "s"}`}
              </span>
            )}
          </p>
          {r.doshas?.length > 0 && (
            <p className="mt-2 flex flex-wrap gap-1">
              {r.doshas.map((d) => (
                <span key={d} className="rounded-full bg-surface-muted px-2 py-0.5 text-[11px] font-medium text-muted">
                  {doshaShort(d)}
                </span>
              ))}
            </p>
          )}
          <div className="mt-auto pt-3">
            <PriceLine net={r.startingPrice} normal={r.startingNormal} from />
          </div>
        </div>
      </Card>
    </LocaleLink>
  );
}

export function RemedyGrid({ items, className }) {
  return (
    <ul className={cn("grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4", className)}>
      {items.map((r) => (
        <li key={r.id}>
          <RemedyCard remedy={r} />
        </li>
      ))}
    </ul>
  );
}

export function RemedyGridSkeleton({ count = 4 }) {
  return (
    <div className="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" aria-busy="true">
      {Array.from({ length: count }, (_, i) => (
        <Skeleton key={i} className="h-72 rounded-2xl" />
      ))}
    </div>
  );
}

/** Shown when the dashboard has remedy bookings switched off. */
export function RemedyStoreOff() {
  return (
    <div className="container-page py-16">
      <Card className="mx-auto max-w-lg p-8 text-center">
        <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-gold-100 text-gold-700 dark:bg-gold-700/30 dark:text-gold-300">
          <Sparkles className="size-7" aria-hidden />
        </span>
        <h1 className="mt-4 font-display text-2xl font-semibold">Remedy bookings are coming soon</h1>
        <p className="mt-2 text-sm text-muted">You can still talk to an astrologer right now for guidance and remedies.</p>
        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
          <ButtonLink href={routes.astrologers} variant="gold">
            Talk to an astrologer
          </ButtonLink>
          <ButtonLink href={routes.home} variant="outline">
            Go home
          </ButtonLink>
        </div>
      </Card>
    </div>
  );
}

/** Error card with retry. */
export function RemedyLoadError({ onRetry, text = "Couldn't load this page." }) {
  return (
    <Card className="mx-auto max-w-lg p-8 text-center">
      <p className="font-semibold">{text}</p>
      <p className="mt-1 text-sm text-muted">Check your connection and try again.</p>
      <button type="button" onClick={onRetry} className="mt-4 text-sm font-semibold text-accent underline-offset-4 hover:underline">
        Try again
      </button>
    </Card>
  );
}
