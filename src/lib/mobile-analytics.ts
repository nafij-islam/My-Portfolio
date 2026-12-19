"use client";

export type MobileAnalyticsEventName = "mobile_tile_tap" | "mobile_hero_cta";

export interface MobileAnalyticsEntry {
  event: MobileAnalyticsEventName;
  payload: Record<string, string>;
  timestamp: number;
}

declare global {
  interface Window {
    gtag?: (
      command: "event",
      eventName: string,
      params?: Record<string, string>
    ) => void;
    dataLayer?: Array<Record<string, unknown>>;
    __nafijAnalytics?: MobileAnalyticsEntry[];
  }
}

/**
 * Emits privacy-safe client analytics events for mobile home screen interactions.
 */
export function trackMobileEvent(
  event: MobileAnalyticsEventName,
  payload: Record<string, string>
): void {
  if (typeof window === "undefined") return;

  const entry: MobileAnalyticsEntry = {
    event,
    payload,
    timestamp: Date.now(),
  };

  try {
    if (!Array.isArray(window.__nafijAnalytics)) {
      window.__nafijAnalytics = [];
    }
    window.__nafijAnalytics.push(entry);
    if (window.__nafijAnalytics.length > 50) {
      window.__nafijAnalytics.shift();
    }

    if (typeof window.gtag === "function") {
      window.gtag("event", event, payload);
    }

    if (Array.isArray(window.dataLayer)) {
      window.dataLayer.push({ event, ...payload });
    }

    window.dispatchEvent(
      new CustomEvent("nafij:analytics", { detail: entry })
    );
  } catch {
    // Never allow telemetry errors to interrupt navigation
  }
}
