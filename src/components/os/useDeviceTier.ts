"use client";

import { useLayoutEffect, useState } from "react";

export type DeviceTier = "mobile" | "tablet" | "desktop";

function getTierFromWidth(width: number): DeviceTier {
  if (width < 768) return "mobile";
  if (width <= 1024) return "tablet";
  return "desktop";
}

/**
 * Resolves viewport breakpoint tier synchronously before first paint:
 * - mobile: < 768px (iOS full-screen mode)
 * - tablet: 768px..1024px (compact dock, windows default maximized)
 * - desktop: > 1024px (full macOS workspace)
 */
export function useDeviceTier(): DeviceTier | null {
  const [tier, setTier] = useState<DeviceTier | null>(null);

  useLayoutEffect(() => {
    const update = () => {
      setTier(getTierFromWidth(window.innerWidth));
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  return tier;
}

export function useIsMobileOS(): boolean {
  return useDeviceTier() === "mobile";
}
