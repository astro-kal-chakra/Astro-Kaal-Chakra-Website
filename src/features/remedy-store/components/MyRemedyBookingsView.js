"use client";

import { useState } from "react";
import { CalendarCheck, ChevronRight, Clock, Video } from "lucide-react";
import { routes } from "@/config/routes";
import { SITE_LOCALE } from "@/config/locale";
import { AccountFilterChips } from "@/features/account/components/AccountControls";
import { AccountShell } from "@/features/account/components/AccountShell";
import { AccountEmptyCard, AccountErrorState, AccountListSkeleton } from "@/features/account/components/AccountStates";
import { usePagedResource } from "@/features/account/hooks/usePagedResource";
import { useNow } from "@/features/remedies/hooks/useRemedyLive";
import { REMEDY_BOOKING_TABS, remedyStoreService } from "@/lib/api/services/remedyStore.service";
import { formatCurrency } from "@/lib/utils/format";
import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { useRemedyBookingUpdates } from "../hooks/useRemedyBookingUpdates";
import { STATUS_TEXT, STATUS_TONE, slotText, startsInText } from "../lib/remedyStore";
import { RemedyImage } from "./RemedyParts";

const TAB_TEXT = { upcoming: "Upcoming", past: "Past", cancelled: "Cancelled" };
const EMPTY = {
  upcoming: { title: "No upcoming bookings", description: "Remedies you book with astrologers show here with their Google Meet link." },
  past: { title: "Nothing here yet", description: "Completed remedies show here. You can rate them too." },
  cancelled: { title: "No cancelled bookings", description: "Bookings cancelled by you or the astrologer show here." },
};

export function RemedyBookingStatus({ booking: b }) {
  if (b.status === "cancelled" && b.refund) return <Badge tone="brand">Refunded</Badge>;
  if (b.status === "cancelled" && b.refundRequested) return <Badge tone="warning">Refund requested</Badge>;
  return <Badge tone={STATUS_TONE[b.status]}>{STATUS_TEXT[b.status] || b.status}</Badge>;
}

function BookingRow({ booking: b, now }) {
  const locale = SITE_LOCALE;
  const soon = b.status === "confirmed" && now && b.startAt > now;
  return (
    <li>
      <LocaleLink href={routes.remedyBooking(b.id)} className="flex gap-3 rounded-2xl border border-line bg-surface p-4 transition-colors hover:border-brand-200 dark:hover:border-brand-700" data-booking={b.id}>
        <RemedyImage src={b.remedy.image} alt="" className="size-14 shrink-0 rounded-xl" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
            <p className="min-w-0 truncate font-semibold">{b.remedy.title}</p>
            <RemedyBookingStatus booking={b} />
          </div>
          <p className="mt-0.5 text-xs text-muted">{`With ${b.astrologer.name} · ${b.code}`}</p>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
            <span className="inline-flex items-center gap-1">
              <Clock className="size-3.5" aria-hidden /> {slotText(b.startAt, b.endAt)}
            </span>
            <span className="tabular-nums">{formatCurrency(b.bill?.total, locale)}</span>
          </div>
          {soon && (
            <p className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-amber-700 dark:text-amber-400">
              <Video className="size-3.5" aria-hidden /> {`${startsInText(b.startAt, now)}${b.meet?.link ? " · Meet link ready" : ""}`}
            </p>
          )}
        </div>
        <ChevronRight className="mt-3 size-4 shrink-0 text-muted" aria-hidden />
      </LocaleLink>
    </li>
  );
}

/** /account/remedy-bookings: booked remedies (Upcoming / Past / Cancelled). */
export function MyRemedyBookingsView() {
  const [tab, setTab] = useState("upcoming");
  const list = usePagedResource(() => remedyStoreService.bookings(tab), tab);
  const now = useNow();
  useRemedyBookingUpdates(() => list.refresh());

  return (
    <AccountShell
      title="Remedy bookings"
      subtitle="Remedies you booked with astrologers on Google Meet."
      actions={
        <ButtonLink href={routes.remedyStore} variant="outline" size="sm">
          Book a remedy
        </ButtonLink>
      }
    >
      <AccountFilterChips className="mb-4" label="Remedy bookings" value={tab} onChange={setTab} options={REMEDY_BOOKING_TABS.map((v) => ({ value: v, label: TAB_TEXT[v] }))} />
      {list.status === "loading" && <AccountListSkeleton rows={3} />}
      {list.status === "error" && <AccountErrorState onRetry={list.reload} />}
      {list.status === "success" && list.items.length === 0 && (
        <AccountEmptyCard icon={CalendarCheck} title={EMPTY[tab].title} description={EMPTY[tab].description} action={tab === "upcoming" ? <ButtonLink href={routes.remedyStore}>Browse remedies</ButtonLink> : null} />
      )}
      {list.status === "success" && list.items.length > 0 && (
        <ul className="space-y-3">
          {list.items.map((b) => (
            <BookingRow key={b.id} booking={b} now={now} />
          ))}
        </ul>
      )}
    </AccountShell>
  );
}
