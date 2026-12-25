"use client";

import { useState } from "react";
import { ArrowLeft, CalendarCheck, CheckCircle2, Clock, Heart, Share2, Star, Users, Video } from "lucide-react";
import { routes } from "@/config/routes";
import { useAuth } from "@/features/auth/context/AuthProvider";
import { useAccountResource } from "@/features/account/hooks/useAccountResource";
import { remedyStoreService } from "@/lib/api/services/remedyStore.service";
import { cn } from "@/lib/utils/cn";
import { useToast } from "@/providers/ToastProvider";
import { Accordion } from "@/components/ui/Accordion";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { RatingStars } from "@/components/ui/RatingStars";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Skeleton } from "@/components/ui/Skeleton";
import { doshaName, remedyErrorText } from "../lib/remedyStore";
import { PriceLine, RemedyGrid, RemedyImage, RemedyLoadError, RemedyStoreOff } from "./RemedyParts";

function Gallery({ images, title }) {
  const [i, setI] = useState(0);
  const list = images?.length ? images : [null];
  return (
    <div>
      <div className="aspect-[4/3] overflow-hidden rounded-3xl border border-line">
        <RemedyImage src={list[i]} alt={title} className="size-full" />
      </div>
      {list.length > 1 && (
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {list.map((src, n) => (
            <button key={src || n} type="button" onClick={() => setI(n)} aria-label={`Picture ${n + 1}`} aria-pressed={i === n} className={cn("size-16 shrink-0 overflow-hidden rounded-xl border-2", i === n ? "border-brand-500" : "border-transparent opacity-80")}>
              <RemedyImage src={src} alt="" className="size-full" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function DetailSkeleton() {
  return (
    <div className="container-page grid gap-8 py-10 lg:grid-cols-2" aria-busy="true">
      <Skeleton className="aspect-[4/3] rounded-3xl" />
      <div className="space-y-4">
        <Skeleton className="h-8 w-3/4 rounded-xl" />
        <Skeleton className="h-5 w-1/2 rounded-xl" />
        <Skeleton className="h-32 rounded-2xl" />
      </div>
    </div>
  );
}

/** /remedies/[slug]: one remedy, with booking button, wishlist and share. */
export function RemedyDetailView({ slug }) {
  const { status: auth, requireAuth } = useAuth();
  const { toast } = useToast();
  const { data: r, status, error, reload, mutate } = useAccountResource(() => remedyStoreService.detail(slug), `${slug}|${auth === "authenticated"}`);
  const [wishBusy, setWishBusy] = useState(false);

  if (status === "loading") return <DetailSkeleton />;
  if (status === "error") {
    if (error?.code === "REMEDY_STORE_OFF") return <RemedyStoreOff />;
    return (
      <div className="container-page py-16">
        {error?.status === 404 ? (
          <EmptyState title="Remedy not found" description="This remedy is not available right now." action={<ButtonLink href={routes.remedyStore}>Remedy Store</ButtonLink>} />
        ) : (
          <RemedyLoadError onRetry={reload} />
        )}
      </div>
    );
  }

  const toggleWish = () =>
    requireAuth(async () => {
      setWishBusy(true);
      try {
        const res = await remedyStoreService.setWish(r.id, !r.wished);
        mutate((d) => ({ ...d, wished: res.wished }));
        toast({ type: "success", title: res.wished ? "Saved to your list" : "Removed from your list" });
      } catch (e) {
        toast({ type: "error", title: "Couldn't save", message: remedyErrorText(e) });
      } finally {
        setWishBusy(false);
      }
    }, "action");

  const share = async () => {
    const url = window.location.href.split("?")[0];
    try {
      if (navigator.share) await navigator.share({ title: r.title, text: r.summary || r.title, url });
      else {
        await navigator.clipboard.writeText(url);
        toast({ type: "success", title: "Link copied" });
      }
    } catch {
      /* closed the share sheet */
    }
  };

  const canBook = r.experts > 0;

  return (
    <div className="container-page py-8 sm:py-10">
      <LocaleLink href={r.category ? routes.remedyCategory(r.category.slug) : routes.remedyStore} className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-fg">
        <ArrowLeft className="size-4" aria-hidden /> {r.category?.name || "Remedy Store"}
      </LocaleLink>

      <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
        <Gallery images={r.images} title={r.title} />

        <div>
          <div className="flex items-start justify-between gap-3">
            <h1 className="font-display text-2xl font-semibold leading-tight tracking-tight sm:text-4xl">{r.title}</h1>
            <div className="flex shrink-0 gap-1">
              <button type="button" onClick={toggleWish} disabled={wishBusy} aria-pressed={Boolean(r.wished)} aria-label={r.wished ? "Remove from saved" : "Save remedy"} className="flex size-10 items-center justify-center rounded-full border border-line hover:bg-surface-muted disabled:opacity-60">
                <Heart className={cn("size-5", r.wished ? "fill-red-500 text-red-500" : "text-muted")} aria-hidden />
              </button>
              <button type="button" onClick={share} aria-label="Share" className="flex size-10 items-center justify-center rounded-full border border-line hover:bg-surface-muted">
                <Share2 className="size-5 text-muted" aria-hidden />
              </button>
            </div>
          </div>

          <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">
            {r.ratingCount > 0 && (
              <span className="inline-flex items-center gap-1">
                <Star className="size-4 fill-gold-500 text-gold-500" aria-hidden /> {`${r.rating} (${r.ratingCount} review${r.ratingCount === 1 ? "" : "s"})`}
              </span>
            )}
            <span className="inline-flex items-center gap-1">
              <Clock className="size-4" aria-hidden /> {`${r.durationMinutes} minutes`}
            </span>
            <span className="inline-flex items-center gap-1">
              <Video className="size-4" aria-hidden /> Google Meet
            </span>
            {r.experts > 0 && (
              <span className="inline-flex items-center gap-1">
                <Users className="size-4" aria-hidden /> {`${r.experts} expert${r.experts === 1 ? "" : "s"}`}
              </span>
            )}
          </p>

          {r.doshas?.length > 0 && (
            <p className="mt-3 flex flex-wrap gap-1.5">
              {r.doshas.map((d) => (
                <span key={d} className="rounded-full bg-gold-100 px-2.5 py-0.5 text-xs font-medium text-gold-700 dark:bg-gold-700/30 dark:text-gold-300">
                  {`For ${doshaName(d)}`}
                </span>
              ))}
            </p>
          )}

          {r.summary && <p className="mt-4 text-fg/90">{r.summary}</p>}

          <Card className="mt-6 p-5">
            <PriceLine net={r.startingPrice} normal={r.startingNormal} discountPercent={r.discountPercent} from className="text-xl" />
            <p className="mt-1 text-xs text-muted">Price depends on the astrologer you choose. GST is added at checkout.</p>
            {canBook ? (
              <ButtonLink href={routes.remedyBook(r.slug)} variant="gold" size="lg" className="mt-4 w-full" data-testid="rs-book-now">
                <CalendarCheck className="size-5" aria-hidden /> Choose expert and time
              </ButtonLink>
            ) : (
              <Button size="lg" className="mt-4 w-full" disabled>
                No expert available right now
              </Button>
            )}
          </Card>
        </div>
      </div>

      <div className="mt-12 grid gap-10 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-10">
          {r.description && (
            <section>
              <SectionHeading title="About this remedy" />
              <p className="whitespace-pre-line leading-relaxed text-fg/90">{r.description}</p>
            </section>
          )}
          {r.benefits?.length > 0 && (
            <section>
              <SectionHeading title="Benefits" />
              <ul className="grid gap-3 sm:grid-cols-2">
                {r.benefits.map((b) => (
                  <li key={b} className="flex items-start gap-2 rounded-xl border border-line bg-surface p-3 text-sm">
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-green-600" aria-hidden /> {b}
                  </li>
                ))}
              </ul>
            </section>
          )}
          <section>
            <SectionHeading title="How it works" />
            <p className="whitespace-pre-line leading-relaxed text-fg/90">{r.howItWorks}</p>
            <p className="mt-3 text-sm text-muted">After you book, you get the Google Meet link and reminders the day before, 1 hour before and 10 minutes before your time.</p>
          </section>
          {r.faqs?.length > 0 && (
            <section>
              <SectionHeading title="Frequently asked questions" />
              <Accordion items={r.faqs.map((f) => ({ q: f.q, a: f.a }))} />
            </section>
          )}
        </div>

        <aside>
          <SectionHeading title="Reviews" />
          {r.reviews?.length ? (
            <ul className="space-y-3">
              {r.reviews.map((v, i) => (
                <li key={i} className="rounded-2xl border border-line bg-surface p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold">{v.name}</span>
                    <RatingStars value={v.rating} size={14} />
                  </div>
                  {v.review && <p className="mt-2 whitespace-pre-line break-words text-sm text-muted">{v.review}</p>}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">No reviews yet. Be the first to book and share your experience.</p>
          )}
        </aside>
      </div>

      {r.similar?.length > 0 && (
        <section className="mt-14">
          <SectionHeading title="Similar remedies" />
          <RemedyGrid items={r.similar.slice(0, 4)} />
        </section>
      )}
    </div>
  );
}
