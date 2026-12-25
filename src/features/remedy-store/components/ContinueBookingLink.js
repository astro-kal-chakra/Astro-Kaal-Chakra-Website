"use client";

import { useEffect, useState } from "react";
import { CalendarCheck } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";
import { clearResume, readResume } from "../lib/remedyStore";

/** After a recharge started from a remedy booking: a button back to that booking (shown on the payment result). */
export function ContinueBookingLink({ className }) {
  const [resume, setResume] = useState(null);
  useEffect(() => {
    const t = setTimeout(() => setResume(readResume()), 0);
    return () => clearTimeout(t);
  }, []);
  if (!resume) return null;
  return (
    <ButtonLink href={resume.href} onClick={clearResume} variant="gold" size="lg" className={className} data-testid="rs-continue">
      <CalendarCheck className="size-5" aria-hidden /> {resume.title ? `Continue booking ${resume.title}` : "Continue your remedy booking"}
    </ButtonLink>
  );
}
