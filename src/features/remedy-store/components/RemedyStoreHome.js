"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarClock, ChevronRight, Heart, Search, ShieldCheck, Sparkles, UserRoundPen, Video, Wallet } from "lucide-react";
import { routes } from "@/config/routes";
import { useAuth } from "@/features/auth/context/AuthProvider";
import { useAccountResource } from "@/features/account/hooks/useAccountResource";
import { remedyStoreService } from "@/lib/api/services/remedyStore.service";
import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { doshaName } from "../lib/remedyStore";
import { RemedyGrid, RemedyGridSkeleton, RemedyImage, RemedyLoadError, RemedyStoreOff } from "./RemedyParts";

export const REMEDY_STEPS = [
  { icon: Sparkles, title: "Pick a remedy", text: "Puja, jaap or guidance chosen for your concern or your kundli doshas." },
  { icon: CalendarClock, title: "Choose expert and time", text: "Compare astrologers, prices and free slots, then pick what suits you." },
  { icon: Wallet, title: "Pay from your wallet", text: "Clear bill with GST. Recharge in seconds if you're short." },
  { icon: Video, title: "Join on Google Meet", text: "You get the video link and reminders before your booking time." },
];

function SearchBox() {
  const router = useRouter();
  const [q, setQ] = useState("");
  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        router.push(q.trim() ? `${routes.remedyAll}?q=${encodeURIComponent(q.trim())}` : routes.remedyAll);
      }}
      className="mt-6 flex max-w-xl items-center gap-2 rounded-full bg-white/95 p-1.5 pl-4 shadow-lg"
    >
      <Search className="size-5 shrink-0 text-brand-600" aria-hidden />
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search remedies, e.g. Mangal Shanti"
        aria-label="Search remedies"
        className="min-w-0 flex-1 bg-transparent text-base text-stone-900 placeholder:text-stone-500 focus:outline-none"
      />
      <button type="submit" className="h-10 shrink-0 rounded-full bg-brand-600 px-5 text-sm font-semibold text-white hover:bg-brand-700">
        Search
      </button>
    </form>
  );
}

/** /remedies: the Remedy Store front page. */
export function RemedyStoreHome() {
  const { status: auth } = useAuth();
  // Re-read once the sign-in state is known, so suggestions are for this user
  const { data, status, reload } = useAccountResource(() => remedyStoreService.home(), auth === "loading" ? "wait" : auth);

  if (status === "success" && !data?.enabled) return <RemedyStoreOff />;

  return (
    <>
      <section className="bg-cosmic text-white">
        <div className="container-page py-10 sm:py-14">
          <p className="text-sm font-semibold uppercase tracking-widest text-white/90">Remedy Store</p>
          <h1 className="mt-2 max-w-2xl font-display text-3xl font-semibold leading-tight sm:text-5xl">
            <span className="text-gradient-gold">Book a remedy with a trusted astrologer</span>
          </h1>
          <p className="mt-3 max-w-2xl text-white/95">Pujas and remedies done for you, live on a Google Meet video call, at a time that suits you.</p>
          <SearchBox />
          <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm text-white/90">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="size-4" aria-hidden /> Verified astrologers
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Video className="size-4" aria-hidden /> Live video call
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Wallet className="size-4" aria-hidden /> Pay from wallet
            </span>
          </div>
        </div>
      </section>

      <div className="container-page space-y-12 py-10 sm:space-y-14 sm:py-12">
        {status === "loading" && <RemedyGridSkeleton count={8} />}
        {status === "error" && <RemedyLoadError onRetry={reload} text="Couldn't load the Remedy Store." />}
        {status === "success" && data?.enabled && (
          <>
            {data.needBirthDetails && (
              <Card className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center" data-testid="rs-need-birth">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-gold-100 text-gold-700 dark:bg-gold-700/30 dark:text-gold-300">
                  <UserRoundPen className="size-5" aria-hidden />
                </span>
                <div className="flex-1">
                  <p className="font-semibold">Get remedies suggested for your kundli</p>
                  <p className="text-sm text-muted">Add your birth date, time and place. We check your chart for doshas and suggest the right remedies.</p>
                </div>
                <ButtonLink href={routes.profile} size="sm" variant="soft">
                  Add birth details
                </ButtonLink>
              </Card>
            )}

            {data.suggested?.remedies?.length > 0 && (
              <section aria-labelledby="rs-suggested" data-testid="rs-suggested">
                <SectionHeading eyebrow="For you" title="Suggested from your kundli" as="h2" />
                <p className="-mt-4 mb-5 flex flex-wrap gap-2 text-sm">
                  {data.suggested.doshas.map((d) => (
                    <LocaleLink key={d} href={`${routes.remedyAll}?dosha=${d}`} className="rounded-full border border-brand-200 bg-brand-50 px-3 py-1 font-medium text-brand-700 hover:bg-brand-100 dark:border-brand-800 dark:bg-brand-950/40 dark:text-brand-200">
                      {`${doshaName(d)} found`}
                    </LocaleLink>
                  ))}
                </p>
                <RemedyGrid items={data.suggested.remedies} />
              </section>
            )}
            {data.suggested && data.suggested.doshas.length === 0 && (
              <Card className="p-5 text-sm">
                <p className="font-semibold">Good news: no major dosha found in your kundli</p>
                <p className="mt-1 text-muted">You can still book any remedy below for peace, health or prosperity.</p>
              </Card>
            )}

            {data.categories?.length > 0 && (
              <section aria-label="Categories">
                <SectionHeading title="Browse by category" action={{ href: routes.remedyAll, label: "All remedies" }} />
                <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                  {data.categories.map((c) => (
                    <li key={c.id}>
                      <LocaleLink href={routes.remedyCategory(c.slug)} className="group flex h-full flex-col items-center gap-2 rounded-2xl border border-line bg-surface p-3 text-center hover:border-brand-300">
                        <RemedyImage src={c.image} alt="" className="size-16 rounded-full" />
                        <span className="text-sm font-semibold leading-tight">{c.name}</span>
                      </LocaleLink>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <section aria-labelledby="rs-popular">
              <SectionHeading title="Popular remedies" action={{ href: routes.remedyAll, label: "See all" }} />
              {data.popular?.length > 0 ? (
                <RemedyGrid items={data.popular} />
              ) : (
                <Card className="p-6 text-center text-sm text-muted">
                  <LocaleLink href={routes.remedyAll} className="font-semibold text-accent">
                    See all remedies
                  </LocaleLink>
                </Card>
              )}
            </section>

            {data.wishlist > 0 && (
              <LocaleLink href={`${routes.remedyAll}?saved=1`} className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-4 hover:border-brand-300">
                <Heart className="size-5 fill-red-500 text-red-500" aria-hidden />
                <span className="flex-1 font-semibold">{`Your saved remedies (${data.wishlist})`}</span>
                <ChevronRight className="size-4 text-muted" aria-hidden />
              </LocaleLink>
            )}

            <section>
              <SectionHeading title="How it works" />
              <ol className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {REMEDY_STEPS.map(({ icon: Icon, title, text }, i) => (
                  <li key={title} className="rounded-2xl border border-line bg-surface p-5">
                    <div className="flex items-center gap-3">
                      <span className="flex size-10 items-center justify-center rounded-full bg-gold-100 text-gold-700 dark:bg-gold-700/30 dark:text-gold-300">
                        <Icon className="size-5" aria-hidden />
                      </span>
                      <span className="font-display text-sm text-muted">0{i + 1}</span>
                    </div>
                    <h3 className="mt-3 font-semibold">{title}</h3>
                    <p className="mt-1 text-sm text-muted">{text}</p>
                  </li>
                ))}
              </ol>
            </section>

            <Card className="flex flex-col items-start gap-3 p-5 sm:flex-row sm:items-center">
              <p className="flex-1 text-sm text-muted">Not sure which remedy you need? Talk to an astrologer first and ask.</p>
              <ButtonLink href={routes.astrologers} size="sm" variant="gold">
                Talk to an astrologer
              </ButtonLink>
            </Card>
          </>
        )}
      </div>
    </>
  );
}
