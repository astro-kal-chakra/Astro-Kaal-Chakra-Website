"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, BadgeCheck, CalendarDays, CheckCircle2, Clock, Languages, LogIn, Star, Video, Wallet } from "lucide-react";
import { routes } from "@/config/routes";
import { SITE_LOCALE } from "@/config/locale";
import { useAuth } from "@/features/auth/context/AuthProvider";
import { AccountTextarea } from "@/features/account/components/AccountControls";
import { useAccountResource } from "@/features/account/hooks/useAccountResource";
import { REMEDY_CONCERN_MAX, remedyStoreService } from "@/lib/api/services/remedyStore.service";
import { userService } from "@/lib/api/services/user.service";
import { cn } from "@/lib/utils/cn";
import { formatCurrency } from "@/lib/utils/format";
import { useToast } from "@/providers/ToastProvider";
import { Avatar } from "@/components/ui/Avatar";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Select } from "@/components/ui/Input";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { Skeleton } from "@/components/ui/Skeleton";
import { BAND_TEXT, EXPERT_SORTS, dayNumber, longDay, monthShort, remedyErrorText, saveResume, slotText, timeText, weekdayShort } from "../lib/remedyStore";
import { PriceLine, RemedyImage, RemedyLoadError, RemedyStoreOff } from "./RemedyParts";

const STEPS = ["Expert", "Date and time", "Review and pay"];

function Stepper({ step }) {
  return (
    <ol className="mb-6 flex items-center gap-2 text-xs font-medium sm:text-sm" aria-label="Booking steps">
      {STEPS.map((s, i) => (
        <li key={s} className="flex min-w-0 items-center gap-2" aria-current={i === step ? "step" : undefined}>
          <span className={cn("flex size-6 shrink-0 items-center justify-center rounded-full text-xs", i < step ? "bg-green-600 text-white" : i === step ? "bg-brand-600 text-white" : "bg-surface-muted text-muted")}>
            {i < step ? <CheckCircle2 className="size-4" aria-hidden /> : i + 1}
          </span>
          <span className={cn("truncate", i === step ? "text-fg" : "text-muted", i !== step && "max-sm:hidden")}>{s}</span>
          {i < STEPS.length - 1 && <span className="h-px w-4 shrink-0 bg-line sm:w-8" aria-hidden />}
        </li>
      ))}
    </ol>
  );
}

// ------------------------------------------------------------------ step 1: expert

function ExpertStep({ slug, sort, onSort, onPick }) {
  const [language, setLanguage] = useState("");
  const { data, status, error, reload } = useAccountResource(() => remedyStoreService.experts(slug, { sort }), `${slug}|${sort}`);
  if (status === "loading") return <ListSkeleton />;
  if (status === "error") return error?.code === "REMEDY_STORE_OFF" ? <RemedyStoreOff /> : <RemedyLoadError onRetry={reload} />;

  const languages = [...new Set(data.experts.flatMap((e) => e.astrologer.languages || []))].sort();
  const rows = language ? data.experts.filter((e) => (e.astrologer.languages || []).includes(language)) : data.experts;

  return (
    <section aria-label="Choose an expert">
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <h2 className="mr-auto text-lg font-semibold">Choose your expert</h2>
        <Select aria-label="Sort experts" value={sort} onChange={(e) => onSort(e.target.value)} className="h-9 w-auto text-sm">
          {EXPERT_SORTS.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </Select>
        {languages.length > 1 && (
          <Select aria-label="Language" value={language} onChange={(e) => setLanguage(e.target.value)} className="h-9 w-auto text-sm">
            <option value="">All languages</option>
            {languages.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </Select>
        )}
      </div>
      {rows.length === 0 ? (
        <EmptyState title="No expert available" description="No astrologer is taking this remedy right now. Please check again later." action={<ButtonLink href={routes.remedyStore}>Other remedies</ButtonLink>} />
      ) : (
        <ul className="space-y-3">
          {rows.map((e) => (
            <li key={e.offerId}>
              <Card className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center" data-expert={e.offerId}>
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <Avatar src={e.astrologer.avatar} name={e.astrologer.name} size={56} />
                  <div className="min-w-0">
                    <p className="flex items-center gap-1 truncate font-semibold">
                      {e.astrologer.name} <BadgeCheck className="size-4 shrink-0 text-brand-500" aria-label="Verified" />
                    </p>
                    <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted">
                      {e.astrologer.rating > 0 && (
                        <span className="inline-flex items-center gap-1">
                          <Star className="size-3.5 fill-gold-500 text-gold-500" aria-hidden /> {`${e.astrologer.rating}${e.astrologer.ratingCount ? ` (${e.astrologer.ratingCount})` : ""}`}
                        </span>
                      )}
                      {e.astrologer.experienceYears > 0 && <span>{`${e.astrologer.experienceYears} yrs exp`}</span>}
                      {e.astrologer.languages?.length > 0 && (
                        <span className="inline-flex items-center gap-1">
                          <Languages className="size-3.5" aria-hidden /> {e.astrologer.languages.join(", ")}
                        </span>
                      )}
                    </p>
                    {e.astrologer.skills?.length > 0 && <p className="mt-0.5 truncate text-xs text-muted">{e.astrologer.skills.slice(0, 3).join(" · ")}</p>}
                  </div>
                </div>
                <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                  <PriceLine net={e.net} normal={e.discount ? e.price : null} discountPercent={e.discountPercent} />
                  <Button size="sm" variant="gold" onClick={() => onPick(e.offerId)}>
                    Select
                  </Button>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function ListSkeleton() {
  return (
    <div className="space-y-3" aria-busy="true">
      {[0, 1, 2].map((i) => (
        <Skeleton key={i} className="h-24 rounded-2xl" />
      ))}
    </div>
  );
}

// ------------------------------------------------------------------ step 2: date and time

function TimeStep({ offerId, date, onDate, onSlot, onBack }) {
  const days = useAccountResource(() => remedyStoreService.days(offerId), offerId);
  const firstFree = days.data?.days?.find((d) => d.available)?.date;
  const day = date || firstFree;
  const slots = useAccountResource(() => (day ? remedyStoreService.slots(offerId, day) : Promise.resolve(null)), `${offerId}|${day || ""}`);
  const stripRef = useRef(null);

  useEffect(() => {
    stripRef.current?.querySelector("[aria-pressed=true]")?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [day, days.status]);

  if (days.status === "loading") return <ListSkeleton />;
  if (days.status === "error") {
    if (days.error?.code === "REMEDY_STORE_OFF") return <RemedyStoreOff />;
    if (days.error?.code === "OFFER_UNAVAILABLE")
      return <EmptyState title="Expert not available" description={remedyErrorText(days.error)} action={<Button onClick={onBack}>Choose another expert</Button>} />;
    return <RemedyLoadError onRetry={days.reload} />;
  }
  if (!firstFree)
    return <EmptyState icon={CalendarDays} title="No free time in the next days" description="This astrologer is fully booked. Please choose another expert." action={<Button onClick={onBack}>Choose another expert</Button>} />;

  const groups = slots.data?.groups?.filter((g) => g.slots.length) || [];

  return (
    <section aria-label="Choose date and time">
      <h2 className="mb-3 text-lg font-semibold">Choose a date</h2>
      <div ref={stripRef} role="group" aria-label="Dates" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-2">
        {days.data.days.map((d) => (
          <button
            key={d.date}
            type="button"
            disabled={!d.available}
            aria-pressed={d.date === day}
            aria-label={`${longDay(d.date)}${d.available ? "" : ", no free time"}`}
            onClick={() => onDate(d.date)}
            data-date={d.date}
            className={cn(
              "flex w-16 shrink-0 flex-col items-center rounded-2xl border py-2 text-center transition-colors disabled:cursor-not-allowed disabled:opacity-40",
              d.date === day ? "border-brand-600 bg-brand-600 text-white dark:border-gold-500 dark:bg-gold-500 dark:text-brand-950" : "border-line bg-surface hover:border-brand-300"
            )}
          >
            <span className="text-[11px] font-medium uppercase">{weekdayShort(d.date)}</span>
            <span className="text-lg font-semibold leading-tight">{dayNumber(d.date)}</span>
            <span className="text-[11px]">{monthShort(d.date)}</span>
          </button>
        ))}
      </div>

      <h2 className="mb-3 mt-6 text-lg font-semibold">{`Free times on ${longDay(day)}`}</h2>
      {(slots.status === "loading" || (slots.status === "success" && !slots.data)) && <Skeleton className="h-40 rounded-2xl" />}
      {slots.status === "error" && <RemedyLoadError onRetry={slots.reload} />}
      {slots.status === "success" && slots.data && groups.length === 0 && <p className="text-sm text-muted">No free time on this day. Please pick another date.</p>}
      {slots.status === "success" && slots.data && (
        <div className="space-y-5">
          {groups.map((g) => (
            <div key={g.key}>
              <p className="mb-2 text-sm font-semibold text-muted">{`${BAND_TEXT[g.key]} (${g.slots.length})`}</p>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-6">
                {g.slots.map((s) => (
                  <button key={s.startAt} type="button" onClick={() => onSlot(s.startAt)} data-slot={s.startAt} className="h-10 rounded-xl border border-line bg-surface text-sm font-medium tabular-nums hover:border-brand-500 hover:bg-brand-50 dark:hover:bg-brand-900/40">
                    {timeText(s.startAt)}
                  </button>
                ))}
              </div>
            </div>
          ))}
          <p className="text-xs text-muted">{`Times are India time (IST). Each booking is ${slots.data.durationMinutes} minutes.`}</p>
        </div>
      )}
    </section>
  );
}

// ------------------------------------------------------------------ step 3: review and pay

const concernKey = (slug) => `akc_remedy_concern_${slug}`;

function BillRow({ label, value, strong, positive }) {
  return (
    <div className={cn("flex justify-between gap-3", strong && "border-t border-line pt-2 text-base font-semibold")}>
      <dt className={strong ? "" : "text-muted"}>{label}</dt>
      <dd className={cn("tabular-nums", positive && "text-green-700 dark:text-green-400")}>{value}</dd>
    </div>
  );
}

function ReviewStep({ slug, offerId, startAt, onChangeTime, onChangeExpert, onSlotTaken }) {
  const locale = SITE_LOCALE;
  const { status: auth, requireAuth, setUser } = useAuth();
  const { toast } = useToast();
  const signedIn = auth === "authenticated";
  const quote = useAccountResource(() => (signedIn ? remedyStoreService.quote(offerId, startAt) : Promise.resolve(null)), `${offerId}|${startAt}|${signedIn}`);
  const profiles = useAccountResource(() => (signedIn ? userService.listBirthProfiles().catch(() => []) : Promise.resolve([])), `p|${signedIn}`);
  const [whom, setWhom] = useState("");
  const [concern, setConcern] = useState(() => {
    try {
      return sessionStorage.getItem(concernKey(slug)) || "";
    } catch {
      return "";
    }
  });
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState(null);
  const [done, setDone] = useState(null);
  const clientKey = useRef({ for: null, key: null });

  useEffect(() => {
    try {
      sessionStorage.setItem(concernKey(slug), concern);
    } catch {
      /* ignore */
    }
  }, [slug, concern]);

  if (auth === "loading") return <ListSkeleton />;
  if (!signedIn)
    return (
      <Card className="p-6 text-center">
        <p className="font-semibold">Log in to book this remedy</p>
        <p className="mt-1 text-sm text-muted">{slotText(startAt)}</p>
        <Button className="mt-4" variant="gold" onClick={() => requireAuth(() => {}, "action")}>
          <LogIn className="size-4" aria-hidden /> Log in to continue
        </Button>
      </Card>
    );
  // null for a moment while the sign-in state settles
  if (quote.status === "loading" || (quote.status === "success" && !quote.data)) return <ListSkeleton />;
  if (quote.status === "error") {
    if (quote.error?.code === "REMEDY_STORE_OFF") return <RemedyStoreOff />;
    return <EmptyState title="This booking can't be made" description={remedyErrorText(quote.error)} action={<Button onClick={onChangeExpert}>Choose another expert</Button>} />;
  }

  const q = quote.data;
  const bill = q.bill;
  const profileList = Array.isArray(profiles.data) ? profiles.data : profiles.data?.items || [];

  if (done) {
    return (
      <Card className="p-6 text-center sm:p-8" data-testid="rs-booked">
        <span className="mx-auto flex size-16 items-center justify-center rounded-full bg-green-100 text-green-600 dark:bg-green-900/40 dark:text-green-400">
          <CheckCircle2 className="size-8" aria-hidden />
        </span>
        <h2 className="mt-4 font-display text-2xl font-semibold">Remedy booked</h2>
        <p className="mt-2 text-muted">{`${done.remedy.title} with ${done.astrologer.name}`}</p>
        <p className="mt-1 font-semibold">{slotText(done.startAt, done.endAt)}</p>
        <p className="mx-auto mt-3 max-w-md text-sm text-muted">
          {done.meet?.link ? "Your Google Meet link is ready in the booking." : "We will send your Google Meet link shortly."} You&apos;ll also get reminders before your time.
        </p>
        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
          <ButtonLink href={routes.remedyBooking(done.id)} variant="gold">
            View booking
          </ButtonLink>
          <ButtonLink href={routes.myRemedyBookings} variant="outline">
            My remedy bookings
          </ButtonLink>
        </div>
      </Card>
    );
  }

  const short = Math.max(0, Math.round((bill.total - q.balance) * 100) / 100);
  const needed = error?.code === "INSUFFICIENT_BALANCE" ? error.need ?? short : short;

  const pay = async () => {
    if (paying) return;
    setPaying(true);
    setError(null);
    const attempt = `${offerId}|${startAt}`;
    if (clientKey.current.for !== attempt) clientKey.current = { for: attempt, key: crypto.randomUUID() };
    try {
      const res = await remedyStoreService.book({ offerId, startAt, concern, profileId: whom || undefined, clientKey: clientKey.current.key });
      setUser((u) => (u ? { ...u, walletBalance: Math.max(0, Math.round((q.balance - bill.total) * 100) / 100) } : u));
      try {
        sessionStorage.removeItem(concernKey(slug));
      } catch {
        /* ignore */
      }
      setDone(res.booking);
    } catch (e) {
      // A definite answer from the server means nothing was charged: the next try is a new attempt
      if (e?.status) clientKey.current = { for: null, key: null };
      if (e?.code === "INSUFFICIENT_BALANCE" && e.data?.balance != null) setUser((u) => (u ? { ...u, walletBalance: e.data.balance } : u));
      if (e?.code === "SLOT_TAKEN") {
        toast({ type: "error", title: "That time was just taken", message: "Please pick another slot." });
        onSlotTaken();
        return;
      }
      if (e?.code === "PROFILE_NOT_FOUND") setWhom("");
      setError({ code: e?.code, text: remedyErrorText(e), need: e?.data?.need });
    } finally {
      setPaying(false);
    }
  };

  const recharge = () => saveResume(window.location.pathname + window.location.search, q.remedy.title);

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="space-y-4">
        <Card className="flex gap-4 p-4">
          <RemedyImage src={q.remedy.image} alt="" className="size-20 shrink-0 rounded-xl" />
          <div className="min-w-0">
            <p className="font-semibold">{q.remedy.title}</p>
            <div className="mt-1 flex items-center gap-2 text-sm text-muted">
              <Avatar src={q.astrologer.avatar} name={q.astrologer.name} size={22} /> {q.astrologer.name}
              <button type="button" onClick={onChangeExpert} className="text-xs font-semibold text-accent hover:underline">
                Change
              </button>
            </div>
            <p className="mt-1 flex flex-wrap items-center gap-x-2 text-sm">
              <Clock className="size-4 text-muted" aria-hidden /> <span className="font-medium">{slotText(startAt, q.endAt)}</span>
              <button type="button" onClick={onChangeTime} className="text-xs font-semibold text-accent hover:underline">
                Change
              </button>
            </p>
            <p className="mt-1 flex items-center gap-1.5 text-xs text-muted">
              <Video className="size-3.5" aria-hidden /> {`Google Meet video call · ${q.remedy.durationMinutes} minutes`}
            </p>
          </div>
        </Card>

        <Card className="space-y-4 p-4">
          {profileList.length > 0 && (
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium">Who is this remedy for?</span>
              <Select value={whom} onChange={(e) => setWhom(e.target.value)}>
                <option value="">Me (my birth details)</option>
                {profileList.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </Select>
            </label>
          )}
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium">Your concern (optional)</span>
            <AccountTextarea
              value={concern}
              maxLength={REMEDY_CONCERN_MAX}
              onChange={(e) => setConcern(e.target.value)}
              placeholder="Tell the astrologer what you want this remedy for, e.g. delay in marriage"
              className="min-h-24"
            />
            <span className="mt-1 block text-right text-xs tabular-nums text-muted">{`${concern.length}/${REMEDY_CONCERN_MAX}`}</span>
          </label>
        </Card>

        <p className="text-xs text-muted">{`You can cancel until ${q.cancelBeforeHours} hours before the time. Refunds for cancelled bookings are handled by our support team.`}</p>
      </div>

      <Card className="h-fit p-5 lg:sticky lg:top-24">
        <h2 className="font-semibold">Bill details</h2>
        <dl className="mt-3 space-y-2 text-sm" data-testid="rs-bill">
          <BillRow label="Remedy price" value={formatCurrency(bill.price, locale)} />
          {bill.discount > 0 && <BillRow label={`Expert discount (${bill.discountPercent}%)`} value={`-${formatCurrency(bill.discount, locale)}`} positive />}
          <BillRow label={`GST (${bill.gstPercent}%)`} value={formatCurrency(bill.gst, locale)} />
          {bill.convenienceFee > 0 && <BillRow label="Convenience fee" value={formatCurrency(bill.convenienceFee, locale)} />}
          <BillRow label="Total to pay" value={formatCurrency(bill.total, locale)} strong />
        </dl>
        <p className="mt-3 flex items-center gap-1.5 text-xs text-muted">
          <Wallet className="size-3.5" aria-hidden /> {`Wallet balance ${formatCurrency(q.balance, locale)}`}
        </p>

        {error && error.code !== "INSUFFICIENT_BALANCE" && (
          <p role="alert" className="mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-700 dark:bg-red-900/30 dark:text-red-300">
            {error.text}
          </p>
        )}
        {needed > 0 ? (
          <div className="mt-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-900/30 dark:text-amber-300" role={error ? "alert" : undefined} data-testid="rs-need">
            <p className="font-semibold">{`Add ${formatCurrency(needed, locale)} to your wallet to book`}</p>
            <p className="mt-0.5 text-xs">You&apos;ll come straight back here after recharging.</p>
            <ButtonLink href={`${routes.wallet}?amount=${Math.ceil(needed)}`} onClick={recharge} variant="gold" className="mt-3 w-full">
              Recharge wallet
            </ButtonLink>
          </div>
        ) : (
          <Button variant="gold" size="lg" className="mt-4 w-full" loading={paying} onClick={pay} data-testid="rs-pay">
            {`Pay ${formatCurrency(bill.total, locale)} and book`}
          </Button>
        )}
      </Card>
    </div>
  );
}

// ------------------------------------------------------------------ page

/** /remedies/[slug]/book: ?offer= &date= &slot= keep the choices, so the page survives a reload or a recharge. */
export function RemedyBookingFlow({ slug }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const offer = params.get("offer") || "";
  const date = params.get("date") || "";
  const slot = Number(params.get("slot")) || 0;
  const sort = EXPERT_SORTS.some((s) => s.value === params.get("sort")) ? params.get("sort") : "rating";
  const step = !offer ? 0 : !slot ? 1 : 2;
  const remedy = useAccountResource(() => remedyStoreService.detail(slug), slug);

  const set = useMemo(
    () => (next) => {
      const sp = new URLSearchParams(params.toString());
      for (const [k, v] of Object.entries(next)) v ? sp.set(k, String(v)) : sp.delete(k);
      router.push(`${pathname}?${sp}`, { scroll: true });
    },
    [params, pathname, router]
  );

  if (remedy.status === "error") {
    if (remedy.error?.code === "REMEDY_STORE_OFF") return <RemedyStoreOff />;
    return (
      <div className="container-page py-16">
        {remedy.error?.status === 404 ? (
          <EmptyState title="Remedy not found" description="This remedy is not available right now." action={<ButtonLink href={routes.remedyStore}>Remedy Store</ButtonLink>} />
        ) : (
          <RemedyLoadError onRetry={remedy.reload} />
        )}
      </div>
    );
  }

  return (
    <div className="container-page max-w-5xl py-8 sm:py-10">
      <LocaleLink href={routes.remedyDetail(slug)} className="mb-3 inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-fg">
        <ArrowLeft className="size-4" aria-hidden /> {remedy.data?.title || "Remedy"}
      </LocaleLink>
      <h1 className="mb-5 font-display text-2xl font-semibold tracking-tight sm:text-3xl">{remedy.data ? `Book ${remedy.data.title}` : "Book remedy"}</h1>
      <Stepper step={step} />
      {step === 0 && <ExpertStep slug={slug} sort={sort} onSort={(v) => set({ sort: v })} onPick={(id) => set({ offer: id, date: "", slot: "" })} />}
      {step === 1 && <TimeStep offerId={offer} date={date} onDate={(d) => set({ date: d })} onSlot={(t) => set({ slot: t })} onBack={() => set({ offer: "", date: "", slot: "" })} />}
      {step === 2 && (
        <ReviewStep
          slug={slug}
          offerId={offer}
          startAt={slot}
          onChangeTime={() => set({ slot: "" })}
          onChangeExpert={() => set({ offer: "", date: "", slot: "" })}
          onSlotTaken={() => set({ slot: "" })}
        />
      )}
    </div>
  );
}
