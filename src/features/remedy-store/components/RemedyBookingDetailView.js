"use client";

import { useState } from "react";
import { AlertTriangle, CalendarCheck, Clock, ExternalLink, MessageSquareText, NotebookPen, ReceiptText, RotateCcw, Star, Video } from "lucide-react";
import { routes } from "@/config/routes";
import { SITE_LOCALE } from "@/config/locale";
import { AccountConfirmModal, AccountTextarea } from "@/features/account/components/AccountControls";
import { AccountShell } from "@/features/account/components/AccountShell";
import { AccountEmptyCard, AccountErrorState } from "@/features/account/components/AccountStates";
import { useAccountResource } from "@/features/account/hooks/useAccountResource";
import { formatDateTime } from "@/features/account/lib/format";
import { useNow } from "@/features/remedies/hooks/useRemedyLive";
import { REMEDY_REVIEW_MAX, remedyStoreService } from "@/lib/api/services/remedyStore.service";
import { cn } from "@/lib/utils/cn";
import { formatCurrency } from "@/lib/utils/format";
import { useToast } from "@/providers/ToastProvider";
import { Button, ButtonLink, buttonClasses } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { RatingStars } from "@/components/ui/RatingStars";
import { Skeleton } from "@/components/ui/Skeleton";
import { useRemedyBookingUpdates } from "../hooks/useRemedyBookingUpdates";
import { remedyErrorText, slotText, startsInText } from "../lib/remedyStore";
import { RemedyBookingStatus } from "./MyRemedyBookingsView";
import { RemedyImage } from "./RemedyParts";

const SectionTitle = ({ icon: Icon, children }) => (
  <h2 className="mb-3 flex items-center gap-2 font-semibold">
    <Icon className="size-4 text-brand-500 dark:text-gold-400" aria-hidden /> {children}
  </h2>
);

function RatingCard({ booking: b, onSaved }) {
  const { toast } = useToast();
  const [stars, setStars] = useState(0);
  const [hover, setHover] = useState(0);
  const [review, setReview] = useState("");
  const [busy, setBusy] = useState(false);

  if (b.rating) {
    return (
      <Card className="p-5">
        <SectionTitle icon={Star}>Your rating</SectionTitle>
        <RatingStars value={b.rating} size={18} />
        {b.review && <p className="mt-2 whitespace-pre-line break-words text-sm text-muted">{b.review}</p>}
      </Card>
    );
  }
  if (!b.canRate) return null;

  const submit = async () => {
    if (!stars || busy) return;
    setBusy(true);
    try {
      onSaved(await remedyStoreService.rate(b.id, { rating: stars, review }));
      toast({ type: "success", title: "Thanks for your rating" });
    } catch (e) {
      toast({ type: "error", title: "Couldn't save your rating", message: remedyErrorText(e) });
      onSaved(null);
    } finally {
      setBusy(false);
    }
  };
  const shown = hover || stars;
  return (
    <Card className="p-5" data-testid="rs-rate">
      <SectionTitle icon={Star}>How was your remedy?</SectionTitle>
      <div role="radiogroup" aria-label="Rating" className="flex gap-1" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" role="radio" aria-checked={stars === n} aria-label={`${n} ${n === 1 ? "star" : "stars"}`} onClick={() => setStars(n)} onMouseEnter={() => setHover(n)} className="rounded-md p-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500">
            <Star className={cn("size-7 transition-colors", n <= shown ? "fill-gold-500 text-gold-500" : "text-line")} aria-hidden />
          </button>
        ))}
      </div>
      <AccountTextarea aria-label="Review (optional)" value={review} maxLength={REMEDY_REVIEW_MAX} onChange={(e) => setReview(e.target.value)} placeholder="Write a short review (optional)" className="mt-3 min-h-20" />
      <Button className="mt-3" size="sm" onClick={submit} loading={busy} disabled={!stars}>
        Submit rating
      </Button>
    </Card>
  );
}

/** One text box in a confirm dialog (cancel reason, refund message, problem). */
function TextDialog({ open, onClose, onConfirm, loading, title, description, confirmLabel, placeholder, required = 0, tone = "danger" }) {
  const [text, setText] = useState("");
  const short = text.trim().length < required;
  return (
    <AccountConfirmModal
      open={open}
      onClose={() => {
        setText("");
        onClose();
      }}
      onConfirm={() => onConfirm(text)}
      loading={loading}
      title={title}
      description={description}
      confirmLabel={confirmLabel}
      confirmDisabled={short}
      tone={tone}
    >
      <AccountTextarea value={text} onChange={(e) => setText(e.target.value)} maxLength={500} placeholder={placeholder} className="mt-4 min-h-24" aria-label={placeholder} />
      {required > 0 && short && <p className="mt-1 text-xs text-muted">{`Please write at least ${required} characters.`}</p>}
    </AccountConfirmModal>
  );
}

/** /account/remedy-bookings/[id]: one booking with the Meet link, cancel, refund request, problem and rating. */
export function RemedyBookingDetailView({ id }) {
  const locale = SITE_LOCALE;
  const { toast } = useToast();
  const { data: b, status, error, reload, refresh, mutate } = useAccountResource(() => remedyStoreService.booking(id), id);
  const now = useNow(15_000);
  const [dialog, setDialog] = useState(null); // cancel | refund | problem
  const [busy, setBusy] = useState(false);

  useRemedyBookingUpdates((bookingId) => {
    if (!bookingId || bookingId === id) refresh();
  });

  const back = { href: routes.myRemedyBookings, label: "Remedy bookings" };
  if (status === "loading")
    return (
      <AccountShell back={back}>
        <div className="space-y-4" aria-busy="true">
          <Skeleton className="h-40 rounded-2xl" />
          <Skeleton className="h-32 rounded-2xl" />
        </div>
      </AccountShell>
    );
  if (status === "error")
    return (
      <AccountShell back={back}>
        {[400, 404, 422].includes(error?.status) ? (
          <AccountEmptyCard icon={CalendarCheck} title="Booking not found" description="This booking doesn't exist or belongs to another account." action={<ButtonLink href={routes.myRemedyBookings}>Remedy bookings</ButtonLink>} />
        ) : (
          <AccountErrorState onRetry={reload} />
        )}
      </AccountShell>
    );

  const act = async (fn, okTitle, okMessage) => {
    setBusy(true);
    try {
      const res = await fn();
      mutate(res?.booking || res);
      setDialog(null);
      toast({ type: "success", title: okTitle, message: typeof okMessage === "function" ? okMessage(res) : okMessage });
    } catch (e) {
      setDialog(null);
      toast({ type: "error", title: "Couldn't do that", message: remedyErrorText(e) });
      refresh();
    } finally {
      setBusy(false);
    }
  };

  const upcoming = b.status === "confirmed" && now != null && b.endAt > now;
  const startsIn = now != null ? startsInText(b.startAt, now) : null;

  return (
    <AccountShell back={back} title={b.remedy.title} subtitle={`Booking ${b.code}`}>
      <div className="space-y-4">
        <Card className="p-5">
          <div className="flex items-start gap-4">
            <RemedyImage src={b.remedy.image} alt="" className="size-16 shrink-0 rounded-xl" />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <p className="font-semibold">{`With ${b.astrologer.name}`}</p>
                <RemedyBookingStatus booking={b} />
              </div>
              <p className="mt-1 flex items-center gap-1.5 text-sm">
                <Clock className="size-4 text-muted" aria-hidden /> <span className="font-medium">{slotText(b.startAt, b.endAt)}</span>
              </p>
              <p className="mt-0.5 text-xs text-muted">{`${b.durationMinutes} minutes on Google Meet · India time`}</p>
            </div>
          </div>

          {b.status === "confirmed" && (
            <div className="mt-4 rounded-xl bg-brand-50 p-4 dark:bg-brand-900/30" data-testid="rs-meet">
              <p className="flex items-center gap-2 font-semibold">
                <Video className="size-4 text-brand-600 dark:text-gold-400" aria-hidden />
                {upcoming ? (b.startAt > now ? `Starts ${startsIn.toLowerCase()}` : "Happening now") : "Booking time is over"}
              </p>
              {b.meet?.link ? (
                b.canJoin ? (
                  <a href={b.meet.link} target="_blank" rel="noopener noreferrer" className={buttonClasses({ variant: "gold", className: "mt-3 w-full sm:w-auto" })} data-testid="rs-join">
                    <Video className="size-4" aria-hidden /> Join Google Meet <ExternalLink className="size-3.5" aria-hidden />
                  </a>
                ) : (
                  <p className="mt-1 text-sm text-muted">
                    {upcoming ? "The Join button opens 15 minutes before your time. " : ""}
                    <a href={b.meet.link} target="_blank" rel="noopener noreferrer" className="break-all font-medium text-accent hover:underline">
                      {b.meet.link}
                    </a>
                  </p>
                )
              ) : (
                <p className="mt-1 text-sm text-muted">We are preparing your Google Meet link. You&apos;ll get a notification as soon as it is ready.</p>
              )}
            </div>
          )}

          {(b.canCancel || (b.status === "confirmed" && !b.canCancel && upcoming)) && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4">
              <p className="text-xs text-muted">
                {b.canCancel ? `You can cancel until ${b.cancelBeforeHours} hours before the time.` : `Cancelling is closed (${b.cancelBeforeHours} hours before the time).`}
              </p>
              {b.canCancel && (
                <Button variant="outline" size="sm" onClick={() => setDialog("cancel")}>
                  Cancel booking
                </Button>
              )}
            </div>
          )}
        </Card>

        {b.doneNote && (
          <Card className="p-5">
            <SectionTitle icon={NotebookPen}>{`Note from ${b.astrologer.name}`}</SectionTitle>
            <p className="whitespace-pre-line break-words text-sm">{b.doneNote}</p>
          </Card>
        )}

        {b.concern && (
          <Card className="p-5">
            <SectionTitle icon={MessageSquareText}>Your concern</SectionTitle>
            <p className="whitespace-pre-line break-words text-sm">{b.concern}</p>
          </Card>
        )}

        {b.status === "cancelled" && (
          <Card className="p-5" data-testid="rs-cancelled">
            <SectionTitle icon={RotateCcw}>{b.cancel?.by === "user" ? "You cancelled this booking" : b.cancel?.by === "astrologer" ? "The astrologer cancelled this booking" : "This booking was cancelled"}</SectionTitle>
            {b.cancel?.reason && <p className="mb-3 text-sm text-muted">{`Reason: ${b.cancel.reason}`}</p>}
            {b.refund ? (
              <p className="text-sm font-semibold text-green-700 dark:text-green-400">{`${formatCurrency(b.refund.amount, locale)} returned to your wallet on ${formatDateTime(b.refund.at, locale)}`}</p>
            ) : b.refundRequested ? (
              <p className="text-sm text-muted">Your refund request is with our support team. We&apos;ll reply on your ticket.</p>
            ) : b.canRequestRefund ? (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm text-muted">Cancelled bookings are refunded by our support team. Send a request and we&apos;ll check it.</p>
                <Button size="sm" variant="soft" onClick={() => setDialog("refund")}>
                  Request refund
                </Button>
              </div>
            ) : null}
            <div className="mt-3 flex flex-wrap gap-2">
              <ButtonLink href={routes.support} size="sm" variant="ghost">
                Help and support
              </ButtonLink>
            </div>
          </Card>
        )}

        {b.refund && b.status !== "cancelled" && (
          <Card className="p-5">
            <SectionTitle icon={RotateCcw}>Refund</SectionTitle>
            <p className="text-sm font-semibold text-green-700 dark:text-green-400">{`${formatCurrency(b.refund.amount, locale)} returned to your wallet`}</p>
          </Card>
        )}

        {b.problem ? (
          <Card className="p-5">
            <SectionTitle icon={AlertTriangle}>Problem reported</SectionTitle>
            <p className="whitespace-pre-line break-words text-sm">{b.problem.reason}</p>
            <p className="mt-2 text-xs text-muted">Our support team is looking into it and will reply on your ticket.</p>
          </Card>
        ) : (
          b.canReport && (
            <Card className="flex flex-wrap items-center justify-between gap-3 p-5">
              <p className="flex-1 text-sm text-muted">Did something go wrong with your remedy call? Tell us and our team will help.</p>
              <Button size="sm" variant="outline" onClick={() => setDialog("problem")}>
                Report a problem
              </Button>
            </Card>
          )
        )}

        <RatingCard key={`rt-${b.rating || 0}-${b.status}`} booking={b} onSaved={(next) => (next ? mutate(next) : refresh())} />

        <Card className="p-5">
          <SectionTitle icon={ReceiptText}>Payment</SectionTitle>
          <dl className="space-y-1.5 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted">Remedy price</dt>
              <dd className="tabular-nums">{formatCurrency(b.bill.price, locale)}</dd>
            </div>
            {b.bill.discount > 0 && (
              <div className="flex justify-between">
                <dt className="text-muted">{`Discount (${b.bill.discountPercent}%)`}</dt>
                <dd className="tabular-nums text-green-700 dark:text-green-400">{`-${formatCurrency(b.bill.discount, locale)}`}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-muted">{`GST (${b.bill.gstPercent}%)`}</dt>
              <dd className="tabular-nums">{formatCurrency(b.bill.gst, locale)}</dd>
            </div>
            {b.bill.convenienceFee > 0 && (
              <div className="flex justify-between">
                <dt className="text-muted">Convenience fee</dt>
                <dd className="tabular-nums">{formatCurrency(b.bill.convenienceFee, locale)}</dd>
              </div>
            )}
            <div className="flex justify-between border-t border-line pt-2 font-semibold">
              <dt>Paid from wallet</dt>
              <dd className="tabular-nums">{formatCurrency(b.bill.total, locale)}</dd>
            </div>
          </dl>
          <p className="mt-2 text-xs text-muted">{`Booked ${formatDateTime(b.createdAt, locale)}`}</p>
        </Card>
      </div>

      <TextDialog
        open={dialog === "cancel"}
        onClose={() => setDialog(null)}
        loading={busy}
        title="Cancel this booking?"
        description="The time will be freed for others. Refunds for cancelled bookings are handled by our support team: after cancelling you can send a refund request."
        confirmLabel="Yes, cancel"
        placeholder="Reason (optional)"
        onConfirm={(reason) => act(() => remedyStoreService.cancel(b.id, reason), "Booking cancelled", "You can request a refund from this page.")}
      />
      <TextDialog
        open={dialog === "refund"}
        onClose={() => setDialog(null)}
        loading={busy}
        tone="primary"
        title="Request a refund"
        description={`We'll open a support ticket for ${formatCurrency(b.bill.total, locale)}. Our team will check and reply there.`}
        confirmLabel="Send request"
        placeholder="Anything you want to tell us (optional)"
        onConfirm={(message) => act(() => remedyStoreService.requestRefund(b.id, message), "Refund request sent", (r) => (r?.ticketNo ? `Ticket ${r.ticketNo}` : undefined))}
      />
      <TextDialog
        open={dialog === "problem"}
        onClose={() => setDialog(null)}
        loading={busy}
        tone="primary"
        required={5}
        title="Report a problem"
        description="Tell us what went wrong. We'll hold the astrologer's payment until our team checks it."
        confirmLabel="Send"
        placeholder="What went wrong?"
        onConfirm={(reason) => act(() => remedyStoreService.reportProblem(b.id, reason), "Problem reported", (r) => (r?.ticketNo ? `Ticket ${r.ticketNo}. Our team will reply soon.` : undefined))}
      />
    </AccountShell>
  );
}
