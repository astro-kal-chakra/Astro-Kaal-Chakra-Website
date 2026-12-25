"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Heart, Search, SearchX } from "lucide-react";
import { routes } from "@/config/routes";
import { useAuth } from "@/features/auth/context/AuthProvider";
import { useAccountResource } from "@/features/account/hooks/useAccountResource";
import { remedyStoreService } from "@/lib/api/services/remedyStore.service";
import { cn } from "@/lib/utils/cn";
import { Button, ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { DOSHA_TEXT } from "../lib/remedyStore";
import { RemedyGrid, RemedyGridSkeleton, RemedyLoadError, RemedyStoreOff } from "./RemedyParts";

/**
 * /remedies/all (search, ?q= ?dosha= ?saved=1) and /remedies/category/[slug].
 * `category` comes from the path; the rest from the query string.
 */
export function RemedyListView({ category }) {
  const router = useRouter();
  const params = useSearchParams();
  const { status: auth, requireAuth } = useAuth();
  const q = params.get("q") || "";
  const dosha = DOSHA_TEXT[params.get("dosha")] ? params.get("dosha") : "";
  const saved = !category && params.get("saved") === "1";
  const [text, setText] = useState(q);

  const key = `${category || ""}|${q}|${dosha}|${saved ? `saved:${auth}` : ""}`;
  const { data, status, error, reload } = useAccountResource(async () => {
    if (saved) {
      if (auth !== "authenticated") return { items: [], category: null, needLogin: auth !== "loading" };
      return { items: await remedyStoreService.wishlist(), category: null };
    }
    return remedyStoreService.list({ category, q, dosha });
  }, key);

  if (status === "error" && error?.code === "REMEDY_STORE_OFF") return <RemedyStoreOff />;

  const go = (next) => {
    const sp = new URLSearchParams();
    const v = { q, dosha, ...next };
    if (v.q) sp.set("q", v.q);
    if (v.dosha) sp.set("dosha", v.dosha);
    const base = category ? routes.remedyCategory(category) : routes.remedyAll;
    router.push(sp.toString() ? `${base}?${sp}` : base);
  };

  const title = saved ? "Saved remedies" : category ? data?.category?.name || "Remedies" : dosha ? `Remedies for ${DOSHA_TEXT[dosha].name}` : q ? `Results for "${q}"` : "All remedies";

  return (
    <div className="container-page py-8 sm:py-10">
      <LocaleLink href={routes.remedyStore} className="mb-3 inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-fg">
        <ArrowLeft className="size-4" aria-hidden /> Remedy Store
      </LocaleLink>
      <h1 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>

      {!saved && (
        <div className="mt-5 space-y-3">
          <form
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              go({ q: text.trim() });
            }}
            className="flex max-w-xl items-center gap-2 rounded-full border border-line bg-surface p-1 pl-4"
          >
            <Search className="size-4 shrink-0 text-muted" aria-hidden />
            <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Search remedies" aria-label="Search remedies" className="h-9 min-w-0 flex-1 bg-transparent text-base focus:outline-none" />
            <Button type="submit" size="sm">
              Search
            </Button>
          </form>
          <div role="group" aria-label="Filter by dosha" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
            {[["", "All"], ...Object.entries(DOSHA_TEXT).map(([k, v]) => [k, v.short])].map(([k, label]) => (
              <button
                key={k || "all"}
                type="button"
                aria-pressed={dosha === k}
                onClick={() => go({ dosha: k })}
                className={cn(
                  "inline-flex h-9 shrink-0 items-center rounded-full border px-4 text-sm font-medium transition-colors",
                  dosha === k ? "border-brand-600 bg-brand-600 text-white dark:border-gold-500 dark:bg-gold-500 dark:text-brand-950" : "border-line bg-surface text-muted hover:text-fg"
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="mt-6">
        {status === "loading" && <RemedyGridSkeleton count={8} />}
        {status === "error" && <RemedyLoadError onRetry={reload} />}
        {status === "success" && data.needLogin && (
          <EmptyState
            icon={Heart}
            title="Log in to see your saved remedies"
            action={
              <Button onClick={() => requireAuth(() => reload(), "action")} variant="gold">
                Log in
              </Button>
            }
          />
        )}
        {status === "success" && !data.needLogin && data.items.length === 0 && (
          <EmptyState
            icon={saved ? Heart : SearchX}
            title={saved ? "No saved remedies yet" : "No remedies found"}
            description={saved ? "Tap the heart on a remedy to save it here." : "Try another word or filter."}
            action={<ButtonLink href={routes.remedyAll}>See all remedies</ButtonLink>}
          />
        )}
        {status === "success" && data.items.length > 0 && (
          <>
            <p className="mb-3 text-sm text-muted" aria-live="polite">{`${data.items.length} ${data.items.length === 1 ? "remedy" : "remedies"}`}</p>
            <RemedyGrid items={data.items} />
          </>
        )}
      </div>
    </div>
  );
}
