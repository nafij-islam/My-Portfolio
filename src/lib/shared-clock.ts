"use client";

import { useEffect, useState } from "react";

type ClockListener = (now: Date) => void;

const secondListeners = new Set<ClockListener>();
const minuteListeners = new Set<ClockListener>();

let sharedTimer: ReturnType<typeof setInterval> | null = null;
let lastMinuteKey = -1;

function startSharedIntervalIfNeeded(): void {
  if (sharedTimer !== null || typeof window === "undefined") return;
  lastMinuteKey = new Date().getMinutes();

  sharedTimer = setInterval(() => {
    const now = new Date();
    secondListeners.forEach((listener) => listener(now));

    const currentMinute = now.getMinutes();
    if (currentMinute !== lastMinuteKey) {
      lastMinuteKey = currentMinute;
      minuteListeners.forEach((listener) => listener(now));
    }
  }, 1000);
}

function stopSharedIntervalIfIdle(): void {
  if (
    sharedTimer !== null &&
    secondListeners.size === 0 &&
    minuteListeners.size === 0
  ) {
    clearInterval(sharedTimer);
    sharedTimer = null;
  }
}

/**
 * Shared 1-second clock subscription backed by a single module-level interval.
 * Returns null prior to client mount to prevent hydration mismatches.
 */
export function useSharedSecondClock(): Date | null {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const listener: ClockListener = (tickDate) => setNow(tickDate);
    secondListeners.add(listener);
    startSharedIntervalIfNeeded();

    return () => {
      secondListeners.delete(listener);
      stopSharedIntervalIfIdle();
    };
  }, []);

  return now;
}

/**
 * Shared 1-minute clock subscription backed by the same single module-level interval.
 * Re-renders consumers only when the wall-clock minute changes.
 */
export function useSharedMinuteClock(): Date | null {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const listener: ClockListener = (tickDate) => setNow(tickDate);
    minuteListeners.add(listener);
    startSharedIntervalIfNeeded();

    return () => {
      minuteListeners.delete(listener);
      stopSharedIntervalIfIdle();
    };
  }, []);

  return now;
}
