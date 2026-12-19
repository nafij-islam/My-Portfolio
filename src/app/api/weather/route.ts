import { NextResponse } from "next/server";
import type {
  DailyForecastPoint,
  HourlyForecastPoint,
  WeatherConditionKind,
  WeatherErrorPayload,
  WeatherSuccessPayload,
} from "@/lib/weather-types";

export const dynamic = "force-dynamic";

const DHAKA_LAT = 23.81;
const DHAKA_LON = 90.41;
const DHAKA_TIMEZONE = "Asia/Dhaka";
const MET_URL = `https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${DHAKA_LAT}&lon=${DHAKA_LON}`;
const REVALIDATE_SECONDS = 1800; // 30 minutes

interface MetSummary {
  symbol_code?: unknown;
}

interface MetPeriod {
  summary?: MetSummary;
  details?: {
    precipitation_amount?: unknown;
  };
}

interface MetTimeseriesEntry {
  time?: unknown;
  data?: {
    instant?: {
      details?: {
        air_temperature?: unknown;
        relative_humidity?: unknown;
        wind_speed?: unknown;
        wind_from_direction?: unknown;
      };
    };
    next_1_hours?: MetPeriod;
    next_6_hours?: MetPeriod;
    next_12_hours?: MetPeriod;
  };
}

interface MetResponse {
  properties?: {
    meta?: {
      updated_at?: unknown;
    };
    timeseries?: unknown;
  };
}

function asNumber(value: unknown, fallback = 0): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function classifySymbol(symbolCode: string): {
  kind: WeatherConditionKind;
  label: string;
} {
  const base = symbolCode.split("_")[0] || "cloudy";

  if (base.includes("thunder")) {
    return { kind: "thunder", label: "Thunderstorm" };
  }
  if (base.includes("snow") || base.includes("sleet")) {
    return { kind: "snow", label: base.includes("sleet") ? "Sleet" : "Snow" };
  }
  if (base.includes("rain")) {
    if (base.includes("heavy")) return { kind: "rain", label: "Heavy Rain" };
    if (base.includes("light")) return { kind: "rain", label: "Light Rain" };
    if (base.includes("showers")) return { kind: "rain", label: "Rain Showers" };
    return { kind: "rain", label: "Rain" };
  }
  if (base === "fog") {
    return { kind: "fog", label: "Foggy" };
  }
  if (base === "cloudy") {
    return { kind: "cloudy", label: "Cloudy" };
  }
  if (base === "partlycloudy") {
    return { kind: "partly-cloudy", label: "Partly Cloudy" };
  }
  if (base === "fair") {
    return { kind: "fair", label: "Mostly Clear" };
  }
  if (base === "clearsky") {
    return { kind: "clear", label: "Clear" };
  }
  return { kind: "partly-cloudy", label: "Partly Cloudy" };
}

function getDhakaDateKey(date: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: DHAKA_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function getDhakaHour(date: Date): number {
  const raw = new Intl.DateTimeFormat("en-US", {
    timeZone: DHAKA_TIMEZONE,
    hour: "2-digit",
    hour12: false,
  }).format(date);
  const parsed = Number.parseInt(raw, 10);
  return parsed === 24 ? 0 : parsed;
}

function formatDhakaHourLabel(date: Date): string {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: DHAKA_TIMEZONE,
    hour: "numeric",
  }).format(date);
}

function formatDhakaDayLabel(date: Date): string {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: DHAKA_TIMEZONE,
    weekday: "short",
  }).format(date);
}

/**
 * Computes Steadman apparent temperature ("feels like") in Celsius from
 * ambient temperature (°C), relative humidity (%), and 10m wind speed (m/s).
 */
function computeFeelsLikeC(tempC: number, humidity: number, windMs: number): number {
  const vaporPressureHpa = (humidity / 100) * 6.105 * Math.exp((17.27 * tempC) / (237.7 + tempC));
  const apparent = tempC + 0.33 * vaporPressureHpa - 0.7 * windMs - 4.0;
  return Math.round(apparent * 10) / 10;
}

function pickSymbolCode(entry: MetTimeseriesEntry): string {
  const next1 = asString(entry.data?.next_1_hours?.summary?.symbol_code);
  if (next1) return next1;
  const next6 = asString(entry.data?.next_6_hours?.summary?.symbol_code);
  if (next6) return next6;
  const next12 = asString(entry.data?.next_12_hours?.summary?.symbol_code);
  return next12 || "partlycloudy_day";
}

function pickPrecipMm(entry: MetTimeseriesEntry): number {
  const p1 = entry.data?.next_1_hours?.details?.precipitation_amount;
  if (typeof p1 === "number" && Number.isFinite(p1)) return p1;
  const p6 = entry.data?.next_6_hours?.details?.precipitation_amount;
  if (typeof p6 === "number" && Number.isFinite(p6)) return p6;
  return 0;
}

function errorResponse(
  code: WeatherErrorPayload["code"],
  message: string,
  status: number
): NextResponse<WeatherErrorPayload> {
  return NextResponse.json(
    { ok: false, code, message },
    {
      status,
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );
}

export async function GET() {
  const configuredUserAgent = process.env.WEATHER_USER_AGENT?.trim();
  const userAgent =
    configuredUserAgent && configuredUserAgent.length > 0
      ? configuredUserAgent
      : "nafij.com-portfolio/1.0 (+https://www.nafij.com/contact)";

  let upstreamResponse: Response;
  try {
    upstreamResponse = await fetch(MET_URL, {
      headers: {
        "User-Agent": userAgent,
        Accept: "application/json",
      },
      next: { revalidate: REVALIDATE_SECONDS },
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    return errorResponse(
      "NETWORK_ERROR",
      "Weather unavailable: could not reach MET Norway service.",
      502
    );
  }

  if (!upstreamResponse.ok) {
    return errorResponse(
      "UPSTREAM_ERROR",
      `Weather unavailable (MET Norway status ${upstreamResponse.status}).`,
      502
    );
  }

  let parsed: MetResponse;
  try {
    parsed = (await upstreamResponse.json()) as MetResponse;
  } catch {
    return errorResponse(
      "INVALID_RESPONSE",
      "Weather unavailable: received malformed forecast data.",
      502
    );
  }

  const rawSeries = parsed.properties?.timeseries;
  if (!Array.isArray(rawSeries) || rawSeries.length === 0) {
    return errorResponse(
      "INVALID_RESPONSE",
      "Weather unavailable: forecast timeseries is empty.",
      502
    );
  }

  const series = rawSeries as MetTimeseriesEntry[];
  const nowDate = new Date();
  const nowMs = nowDate.getTime();

  // Select entry closest to current time (not more than 90m in past)
  let currentEntry = series[0];
  let bestDelta = Infinity;
  for (const entry of series.slice(0, 12)) {
    const timeStr = asString(entry.time);
    const ms = Date.parse(timeStr);
    if (!Number.isFinite(ms)) continue;
    const delta = Math.abs(ms - nowMs);
    if (delta < bestDelta) {
      bestDelta = delta;
      currentEntry = entry;
    }
  }

  const currentDetails = currentEntry.data?.instant?.details;
  if (!currentDetails || typeof currentDetails.air_temperature !== "number") {
    return errorResponse(
      "INVALID_RESPONSE",
      "Weather unavailable: missing current temperature readings.",
      502
    );
  }

  const curTempC = asNumber(currentDetails.air_temperature);
  const curHumidity = Math.round(asNumber(currentDetails.relative_humidity));
  const curWindMs = asNumber(currentDetails.wind_speed);
  const curWindDir = Math.round(asNumber(currentDetails.wind_from_direction));
  const curSymbol = pickSymbolCode(currentEntry);
  const curClassified = classifySymbol(curSymbol);
  const curDate = new Date(asString(currentEntry.time, nowDate.toISOString()));
  const curHourDhaka = getDhakaHour(curDate);
  const curIsDay = curSymbol.includes("_night")
    ? false
    : curSymbol.includes("_day")
      ? true
      : curHourDhaka >= 6 && curHourDhaka < 18;

  // Build 24-hour strip from currentEntry onward
  const hourly: HourlyForecastPoint[] = [];
  const startIdx = Math.max(0, series.indexOf(currentEntry));
  for (const entry of series.slice(startIdx, startIdx + 24)) {
    const timeIso = asString(entry.time);
    const tMs = Date.parse(timeIso);
    const tempVal = entry.data?.instant?.details?.air_temperature;
    if (!Number.isFinite(tMs) || typeof tempVal !== "number") continue;

    const d = new Date(tMs);
    const sym = pickSymbolCode(entry);
    const classified = classifySymbol(sym);
    const hDhaka = getDhakaHour(d);
    const entryIsDay = sym.includes("_night")
      ? false
      : sym.includes("_day")
        ? true
        : hDhaka >= 6 && hDhaka < 18;

    hourly.push({
      timeIso,
      hourLabel: hourly.length === 0 ? "Now" : formatDhakaHourLabel(d),
      tempC: Math.round(tempVal),
      symbolCode: sym,
      conditionKind: classified.kind,
      isDay: entryIsDay,
      precipMm: Math.round(pickPrecipMm(entry) * 10) / 10,
    });
  }

  // Group all entries by Dhaka calendar date to compute daily High / Low from hourly data
  interface DayBucket {
    dateKey: string;
    sampleDate: Date;
    temps: number[];
    precipTotal: number;
    middayDist: number;
    middaySymbol: string;
  }

  const dayBuckets = new Map<string, DayBucket>();
  for (const entry of series) {
    const timeIso = asString(entry.time);
    const tMs = Date.parse(timeIso);
    const tempVal = entry.data?.instant?.details?.air_temperature;
    if (!Number.isFinite(tMs) || typeof tempVal !== "number") continue;

    const d = new Date(tMs);
    const key = getDhakaDateKey(d);
    const hourDhaka = getDhakaHour(d);
    const sym = pickSymbolCode(entry);
    const dist = Math.abs(hourDhaka - 13);
    const precip1 = entry.data?.next_1_hours?.details?.precipitation_amount;
    const precipStep =
      typeof precip1 === "number" && Number.isFinite(precip1)
        ? precip1
        : 0;

    const existing = dayBuckets.get(key);
    if (!existing) {
      dayBuckets.set(key, {
        dateKey: key,
        sampleDate: d,
        temps: [tempVal],
        precipTotal: precipStep,
        middayDist: dist,
        middaySymbol: sym,
      });
    } else {
      existing.temps.push(tempVal);
      existing.precipTotal += precipStep;
      if (dist < existing.middayDist) {
        existing.middayDist = dist;
        existing.middaySymbol = sym;
      }
    }
  }

  const todayKey = getDhakaDateKey(nowDate);
  const sortedKeys = Array.from(dayBuckets.keys())
    .filter((k) => k >= todayKey)
    .sort()
    .slice(0, 7);

  const daily: DailyForecastPoint[] = sortedKeys.map((key, index) => {
    const bucket = dayBuckets.get(key)!;
    const classified = classifySymbol(bucket.middaySymbol);
    const highC = Math.round(Math.max(...bucket.temps));
    const lowC = Math.round(Math.min(...bucket.temps));
    return {
      dateKey: key,
      dayLabel: index === 0 ? "Today" : formatDhakaDayLabel(bucket.sampleDate),
      highC,
      lowC,
      symbolCode: bucket.middaySymbol,
      conditionKind: classified.kind,
      conditionLabel: classified.label,
      precipMm: Math.round(bucket.precipTotal * 10) / 10,
    };
  });

  const todayBucket = daily[0];
  const payload: WeatherSuccessPayload = {
    ok: true,
    location: "Dhaka",
    latitude: DHAKA_LAT,
    longitude: DHAKA_LON,
    updatedAtIso: asString(parsed.properties?.meta?.updated_at, nowDate.toISOString()),
    fetchedAtIso: nowDate.toISOString(),
    current: {
      temperatureC: Math.round(curTempC),
      feelsLikeC: Math.round(computeFeelsLikeC(curTempC, curHumidity, curWindMs)),
      humidity: curHumidity,
      windSpeedKmh: Math.round(curWindMs * 3.6),
      windDirectionDeg: curWindDir,
      precipitationMm: Math.round(pickPrecipMm(currentEntry) * 10) / 10,
      symbolCode: curSymbol,
      conditionKind: curClassified.kind,
      conditionLabel: curClassified.label,
      isDay: curIsDay,
    },
    todayHighC: todayBucket ? todayBucket.highC : Math.round(curTempC),
    todayLowC: todayBucket ? todayBucket.lowC : Math.round(curTempC),
    hourly,
    daily,
  };

  return NextResponse.json(payload, {
    status: 200,
    headers: {
      "Cache-Control": "public, max-age=300, s-maxage=1800, stale-while-revalidate=3600",
    },
  });
}
