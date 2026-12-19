"use client";

import { useCallback, useEffect, useState } from "react";
import type { WeatherApiResponse, WeatherSuccessPayload } from "@/lib/weather-types";

export type WeatherTempUnit = "C" | "F";

const TEMP_UNIT_STORAGE_KEY = "nafij-os-weather-unit-v1";
const WEATHER_REFRESH_MS = 30 * 60 * 1000;

interface SharedWeatherSnapshot {
  status: "idle" | "loading" | "ready" | "error";
  data: WeatherSuccessPayload | null;
  errorMessage: string | null;
  fetchedAtMs: number;
}

let snapshot: SharedWeatherSnapshot = {
  status: "idle",
  data: null,
  errorMessage: null,
  fetchedAtMs: 0,
};

let inflightRequest: Promise<void> | null = null;
const subscribers = new Set<(next: SharedWeatherSnapshot) => void>();

function notify(): void {
  subscribers.forEach((cb) => cb({ ...snapshot }));
}

async function performFetch(force: boolean): Promise<void> {
  const age = Date.now() - snapshot.fetchedAtMs;
  if (!force && snapshot.data && age < WEATHER_REFRESH_MS) {
    return;
  }
  if (inflightRequest) {
    return inflightRequest;
  }

  snapshot = {
    ...snapshot,
    status: snapshot.data ? snapshot.status : "loading",
  };
  notify();

  inflightRequest = (async () => {
    try {
      const response = await fetch("/api/weather", {
        cache: force ? "no-store" : "default",
      });
      const payload = (await response.json()) as WeatherApiResponse;
      if (!response.ok || !payload.ok) {
        const message =
          !payload.ok && payload.message
            ? payload.message
            : "Weather data is currently unavailable.";
        snapshot = {
          status: "error",
          data: null,
          errorMessage: message,
          fetchedAtMs: Date.now(),
        };
      } else {
        snapshot = {
          status: "ready",
          data: payload,
          errorMessage: null,
          fetchedAtMs: Date.now(),
        };
      }
    } catch {
      snapshot = {
        status: "error",
        data: null,
        errorMessage: "Unable to reach weather service.",
        fetchedAtMs: Date.now(),
      };
    } finally {
      inflightRequest = null;
      notify();
    }
  })();

  return inflightRequest;
}

export function useWeatherData() {
  const [state, setState] = useState<SharedWeatherSnapshot>(() => ({ ...snapshot }));

  useEffect(() => {
    const listener = (next: SharedWeatherSnapshot) => setState(next);
    subscribers.add(listener);
    void performFetch(false);

    return () => {
      subscribers.delete(listener);
    };
  }, []);

  const refresh = useCallback(() => {
    void performFetch(true);
  }, []);

  return {
    ...state,
    refresh,
  };
}

export function readSavedTempUnit(): WeatherTempUnit {
  if (typeof window === "undefined") return "C";
  try {
    const saved = window.localStorage.getItem(TEMP_UNIT_STORAGE_KEY);
    return saved === "F" ? "F" : "C";
  } catch {
    return "C";
  }
}

export function saveTempUnit(unit: WeatherTempUnit): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(TEMP_UNIT_STORAGE_KEY, unit);
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

export function convertTemp(tempC: number, unit: WeatherTempUnit): number {
  if (unit === "F") {
    return Math.round((tempC * 9) / 5 + 32);
  }
  return Math.round(tempC);
}
