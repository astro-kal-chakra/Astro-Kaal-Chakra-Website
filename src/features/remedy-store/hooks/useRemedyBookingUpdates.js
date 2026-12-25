"use client";

import { useEffect, useEffectEvent } from "react";
import { SOCKET_EVENTS } from "@/lib/socket/events";
import { useSocket } from "@/providers/SocketProvider";

/** Server event when a remedy booking changes (booked, Meet link ready, done, cancelled, refunded). */
const BOOKING_EVENT = "remedy:booking";

/**
 * Runs `onUpdate(bookingId)` when a remedy booking changes (socket event or its notification) and when the tab
 * comes back into view (bookingId null), so open screens refresh themselves.
 */
export function useRemedyBookingUpdates(onUpdate) {
  const { socket } = useSocket();
  const handle = useEffectEvent((id) => onUpdate(id || null));

  useEffect(() => {
    if (!socket) return;
    const onBooking = (p) => handle(p?.bookingId);
    const onNote = (n) => n?.type === "remedy" && n.data?.bookingId && handle(n.data.bookingId);
    socket.on(BOOKING_EVENT, onBooking);
    socket.on(SOCKET_EVENTS.NOTIFICATION, onNote);
    return () => {
      socket.off(BOOKING_EVENT, onBooking);
      socket.off(SOCKET_EVENTS.NOTIFICATION, onNote);
    };
  }, [socket]);

  useEffect(() => {
    const onChange = () => document.visibilityState === "visible" && handle(null);
    document.addEventListener("visibilitychange", onChange);
    return () => document.removeEventListener("visibilitychange", onChange);
  }, []);
}
