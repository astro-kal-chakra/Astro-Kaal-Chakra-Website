"use client";

import { useEffect, useState } from "react";
import { remedyStoreService } from "@/lib/api/services/remedyStore.service";

const TTL_MS = 60_000;
/** One check per minute, shared by the header, the account menu and the store pages. */
let cached = null;

function load() {
  if (cached && Date.now() - cached.at < TTL_MS) return cached.promise;
  const promise = remedyStoreService
    .home()
    .then((h) => Boolean(h?.enabled))
    .catch(() => {
      cached = null;
      return false;
    });
  cached = { promise, at: Date.now() };
  return promise;
}

/** Forget the cached answer (after REMEDY_STORE_OFF, so links hide themselves). */
export function invalidateRemedyStoreConfig() {
  cached = null;
}

/** True when the dashboard has turned remedy bookings on (header link, account menu). False while loading. */
export function useRemedyStoreEnabled() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    let alive = true;
    load().then((v) => alive && setOn(v));
    return () => {
      alive = false;
    };
  }, []);
  return on;
}
