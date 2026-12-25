"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { LogOut, Menu, User, Wallet, X } from "lucide-react";
import { routes } from "@/config/routes";
import { useAuth } from "@/features/auth/context/AuthProvider";
import { LanguageToggle } from "@/features/translate/components/LanguageToggle";
import { NotificationBell } from "@/features/notifications/components/NotificationBell";
import { useRemedyStoreEnabled } from "@/features/remedy-store/hooks/useRemedyStoreConfig";
import { cn } from "@/lib/utils/cn";
import { formatCurrency } from "@/lib/utils/format";
import { ButtonLink } from "@/components/ui/Button";
import { LocaleLink } from "@/components/ui/LocaleLink";
import { Skeleton } from "@/components/ui/Skeleton";
import { Logo } from "./Logo";
import { ThemeToggle } from "./ThemeToggle";
import { label as t } from "@/lib/labels";
import { SITE_LOCALE } from "@/config/locale";

const NAV = [
  { href: routes.astrologers, key: "nav.astrologers" },
  { href: routes.horoscope, key: "nav.horoscope" },
  { href: routes.kundli, key: "nav.kundli" },
  // Secondary links only show on very wide screens (always in the mobile menu + footer).
  { href: routes.kundliMatching, key: "nav.kundliMatching", wideOnly: true },
  { href: routes.panchang, key: "nav.panchang", wideOnly: true },
  { href: routes.live, key: "nav.live" },
  // Shown only while the dashboard has remedy bookings on
  { href: routes.remedyStore, key: "nav.remedyStore", feature: "remedyStore" },
  { href: routes.blog, key: "nav.blog" },
];

function AuthArea() {
  const locale = SITE_LOCALE;
  const { status, user, logout } = useAuth();

  if (status === "loading") return <Skeleton className="h-9 w-24 rounded-full" />;
  if (status !== "authenticated") {
    return (
      <ButtonLink href={routes.login} size="sm">
        Login
      </ButtonLink>
    );
  }
  return (
    <div className="flex items-center gap-2">
      <NotificationBell />
      <LocaleLink
        href={routes.wallet}
        className="flex h-9 items-center gap-1.5 rounded-full border border-brand-200 bg-brand-50 px-3 text-sm font-semibold text-brand-700 hover:bg-brand-100 dark:border-brand-800 dark:bg-brand-950/40 dark:text-brand-200 dark:hover:bg-brand-900/60 dark:hover:text-brand-100"
      >
        <Wallet className="size-4" aria-hidden />
        <span translate="no" className="notranslate">{formatCurrency(user?.walletBalance ?? 0, locale)}</span>
      </LocaleLink>
      <LocaleLink href={routes.account} className="hidden size-9 items-center justify-center rounded-full border border-line sm:flex" aria-label="My Account">
        <User className="size-4" />
      </LocaleLink>
      <button onClick={() => logout()} className="hidden size-9 items-center justify-center rounded-full border border-line lg:flex" aria-label="Logout">
        <LogOut className="size-4" />
      </button>
    </div>
  );
}

/**
 * Guarantees the full site name in the header. After layout (and on every resize, font load or
 * translation that changes the menu width) it checks whether the wordmark is being cut off; if so it
 * sets data-compact on the row, which hides the optional menu links (still in the mobile menu + footer).
 * Pure DOM attributes, so no React re-render.
 */
function useNameFit() {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const row = ref.current;
    if (!row) return;
    const fit = () => {
      const name = row.querySelector("[data-wordmark]");
      row.dataset.compact = "false"; // try with every link shown first
      if (name && name.offsetParent && name.scrollWidth > name.clientWidth + 1) row.dataset.compact = "true";
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(row);
    const nav = row.querySelector("nav");
    if (nav) ro.observe(nav);
    document.fonts?.ready.then(fit);
    return () => ro.disconnect();
  }, []);
  return ref;
}

export function Header() {
  const { isAuthenticated, logout } = useAuth();
  const pathname = usePathname();
  // Menu is "open for a given path", so navigating auto-closes it without an effect.
  const [openOn, setOpenOn] = useState(null);
  const rowRef = useNameFit();
  const remedyStore = useRemedyStoreEnabled();
  const nav = NAV.filter((item) => !item.feature || (item.feature === "remedyStore" && remedyStore));
  const open = openOn === pathname;
  const setOpen = (fn) => setOpenOn(fn(open) ? pathname : null);

  // Match whole path segments so "/kundli" isn't active on "/kundli-matching".
  const rel = pathname.replace(new RegExp(`^/${SITE_LOCALE}(?=/|$)`), "") || "/";
  const isActive = (href) => rel === href || rel.startsWith(`${href}/`);

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface/90 backdrop-blur-md">
      <div ref={rowRef} className="group/header container-page flex h-16 items-center gap-4">
        <button className="-ml-2 p-2 xl:hidden" onClick={() => setOpen((o) => !o)} aria-label="Menu" aria-expanded={open}>
          {open ? <X className="size-6" /> : <Menu className="size-6" />}
        </button>
        {/* Site name only where the row has room for it (logged in, the account buttons need the space at 640–768px) */}
        <Logo priority wordmarkClassName={isAuthenticated ? "hidden min-[480px]:inline sm:hidden md:inline" : "hidden min-[480px]:inline"} />
        {/* Live-site spacing from 2xl (1536px, where the container widens); slightly tighter below so the full name fits (e.g. logged in + Hindi labels) */}
        <nav className="ml-2 hidden items-center gap-1 xl:flex 2xl:ml-6" aria-label="Main">
          {nav.map((item) => (
            <LocaleLink
              key={item.href}
              href={item.href}
              aria-current={isActive(item.href) ? "page" : undefined}
              className={cn(
                // Active: saffron text + a short saffron bar under it
                "relative whitespace-nowrap px-2 py-2 text-sm font-medium text-muted transition-colors hover:text-fg 2xl:px-3",
                "after:absolute after:inset-x-2 2xl:after:inset-x-3 after:-bottom-[13px] after:h-0.5 after:rounded-full after:bg-brand-500 after:opacity-0 after:transition-opacity",
                // From 2xl (1536px), where the page container widens to fit all links plus the full site name.
                // Logged in, the account controls take that room, so secondary links stay in the menu + footer.
                item.wideOnly && (isAuthenticated ? "hidden" : "hidden 2xl:block group-data-[compact=true]/header:hidden"),
                isActive(item.href) && "text-accent after:opacity-100"
              )}
            >
              {t(item.key)}
            </LocaleLink>
          ))}
        </nav>
        <div className="ml-auto flex shrink-0 items-center gap-2">
          {/* Phones: compact EN/हिं (guests only, logged-in header is full) · tablet+: full labels */}
          {/* Logged in: keep the compact toggle on desktop too, so the header fits its container */}
          <LanguageToggle variant="compact" className={isAuthenticated ? "hidden sm:inline-flex" : "inline-flex md:hidden"} />
          {!isAuthenticated && <LanguageToggle className="hidden md:inline-flex" />}
          <span className="hidden sm:block">
            <ThemeToggle />
          </span>
          <AuthArea />
        </div>
      </div>

      {open && (
        <nav className="border-t border-line bg-surface xl:hidden" aria-label="Mobile">
          <div className="container-page flex flex-col py-3">
            {nav.map((item) => (
              <LocaleLink key={item.href} href={item.href} className="rounded-lg px-2 py-3 font-medium hover:bg-surface-muted">
                {t(item.key)}
              </LocaleLink>
            ))}
            {isAuthenticated && (
              <div className="mt-2 flex flex-col border-t border-line pt-2">
                <LocaleLink href={routes.account} className="flex items-center gap-2 rounded-lg px-2 py-3 font-medium hover:bg-surface-muted">
                  <User className="size-4" aria-hidden /> My Account
                </LocaleLink>
                <LocaleLink href={routes.wallet} className="flex items-center gap-2 rounded-lg px-2 py-3 font-medium hover:bg-surface-muted">
                  <Wallet className="size-4" aria-hidden /> Wallet
                </LocaleLink>
                <button onClick={() => logout()} className="flex items-center gap-2 rounded-lg px-2 py-3 text-left font-medium text-red-600 hover:bg-surface-muted">
                  <LogOut className="size-4" aria-hidden /> Logout
                </button>
              </div>
            )}
            <div className="mt-3 flex items-center gap-2 border-t border-line pt-4">
              <LanguageToggle variant="block" className="flex-1" />
              <ThemeToggle />
            </div>
          </div>
        </nav>
      )}
    </header>
  );
}
