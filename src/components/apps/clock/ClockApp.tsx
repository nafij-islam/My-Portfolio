"use client";

import { useEffect, useMemo, useState } from "react";
import { CalendarCheck, Clock as ClockIcon } from "lucide-react";

import { availability } from "@/data/availability";
import { useSharedSecondClock } from "@/lib/shared-clock";
import {
  buildAvailabilitySegmentsForDates,
  formatMinutesHHMM,
  formatOffsetDifference,
  getShortTimeZoneLabel,
  getVisitorTimeZone,
  getZonedDateParts,
} from "@/lib/timezone-utils";
import { useOSStore } from "@/store/os-store";

interface MinuteSegment {
  start: number;
  end: number;
}

const VISITOR_DAYTIME_START = 8 * 60; // 08:00 local daytime start
const VISITOR_DAYTIME_END = 21 * 60; // 21:00 local daytime end
const WEEKDAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

function AnalogClockFace({
  hour,
  minute,
  second,
  label,
}: {
  hour: number;
  minute: number;
  second: number;
  label: string;
}) {
  const secAngle = second * 6;
  const minAngle = minute * 6 + second * 0.1;
  const hourAngle = (hour % 12) * 30 + minute * 0.5;

  return (
    <svg
      viewBox="0 0 120 120"
      role="img"
      aria-label={label}
      className="os-clock-app-dial h-32 w-32 shrink-0"
    >
      <circle cx="60" cy="60" r="56" className="os-clock-face" strokeWidth="1" />
      {Array.from({ length: 60 }).map((_, i) => {
        const isMajor = i % 5 === 0;
        const angle = i * 6;
        return (
          <line
            key={i}
            x1="60"
            y1={isMajor ? "9" : "10.5"}
            x2="60"
            y2={isMajor ? "16" : "13.5"}
            strokeWidth={isMajor ? "1.8" : "1"}
            strokeLinecap="round"
            className={isMajor ? "os-clock-tick-major" : "os-clock-tick"}
            transform={`rotate(${angle} 60 60)`}
          />
        );
      })}
      {/* Hour Hand */}
      <line
        x1="60"
        y1="60"
        x2="60"
        y2="32"
        strokeWidth="3.2"
        strokeLinecap="round"
        className="os-clock-hand"
        transform={`rotate(${hourAngle} 60 60)`}
      />
      {/* Minute Hand */}
      <line
        x1="60"
        y1="60"
        x2="60"
        y2="20"
        strokeWidth="2.2"
        strokeLinecap="round"
        className="os-clock-hand"
        transform={`rotate(${minAngle} 60 60)`}
      />
      {/* Red Second Hand */}
      <line
        x1="60"
        y1="69"
        x2="60"
        y2="16"
        strokeWidth="1.4"
        strokeLinecap="round"
        className="os-clock-second-hand"
        transform={`rotate(${secAngle} 60 60)`}
      />
      <circle cx="60" cy="60" r="2.6" className="os-clock-second-dot" />
    </svg>
  );
}

function intersectRanges(
  a: MinuteSegment[],
  bStart: number,
  bEnd: number
): MinuteSegment[] {
  const out: MinuteSegment[] = [];
  for (const seg of a) {
    const s = Math.max(seg.start, bStart);
    const e = Math.min(seg.end, bEnd);
    if (e > s) out.push({ start: s, end: e });
  }
  return out;
}

export default function ClockApp() {
  const openApp = useOSStore((s) => s.openApp);
  const secondNow = useSharedSecondClock();
  const [visitorZone, setVisitorZone] = useState<string>("UTC");

  useEffect(() => {
    setVisitorZone(getVisitorTimeZone());
  }, []);

  const refDate = useMemo(
    () => secondNow ?? new Date("2026-12-19T12:00:00Z"),
    [secondNow]
  );

  const dhakaParts = useMemo(
    () => getZonedDateParts(refDate, availability.timezone),
    [refDate]
  );
  const visitorParts = useMemo(
    () => getZonedDateParts(refDate, visitorZone),
    [refDate, visitorZone]
  );

  const dhakaDigital = useMemo(
    () =>
      new Intl.DateTimeFormat("en-US", {
        timeZone: availability.timezone,
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      }).format(refDate),
    [refDate]
  );

  const visitorDigital = useMemo(
    () =>
      new Intl.DateTimeFormat("en-US", {
        timeZone: visitorZone,
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      }).format(refDate),
    [refDate, visitorZone]
  );

  const dhakaDateLabel = useMemo(
    () =>
      new Intl.DateTimeFormat("en-US", {
        timeZone: availability.timezone,
        weekday: "short",
        month: "short",
        day: "numeric",
      }).format(refDate),
    [refDate]
  );

  const visitorDateLabel = useMemo(
    () =>
      new Intl.DateTimeFormat("en-US", {
        timeZone: visitorZone,
        weekday: "short",
        month: "short",
        day: "numeric",
      }).format(refDate),
    [refDate, visitorZone]
  );

  const offsetSummary = useMemo(
    () => formatOffsetDifference(availability.timezone, visitorZone, refDate),
    [visitorZone, refDate]
  );

  const dhakaShort = useMemo(
    () => getShortTimeZoneLabel(refDate, availability.timezone),
    [refDate]
  );
  const visitorShort = useMemo(
    () => getShortTimeZoneLabel(refDate, visitorZone),
    [refDate, visitorZone]
  );

  // Project Nafij's working hours onto visitor's today date for the 24-hour overlap bar
  const myWorkInVisitorDay = useMemo<MinuteSegment[]>(() => {
    const map = buildAvailabilitySegmentsForDates(
      [visitorParts.dateKey],
      availability.timezone,
      visitorZone,
      [0, 1, 2, 3, 4, 5, 6],
      availability.start,
      availability.end
    );
    const segs = map.get(visitorParts.dateKey) ?? [];
    return segs.map((s) => ({ start: s.startMinutes, end: s.endMinutes }));
  }, [visitorParts.dateKey, visitorZone]);

  const overlapSegments = useMemo(
    () =>
      intersectRanges(
        myWorkInVisitorDay,
        VISITOR_DAYTIME_START,
        VISITOR_DAYTIME_END
      ),
    [myWorkInVisitorDay]
  );

  const bestCallWindow = useMemo(() => {
    if (overlapSegments.length === 0) return null;
    return overlapSegments.reduce((longest, cur) =>
      cur.end - cur.start > longest.end - longest.start ? cur : longest
    );
  }, [overlapSegments]);

  const visitorCityLabel =
    visitorZone.split("/").pop()?.replace(/_/g, " ") ?? visitorZone;
  const workingDaysText = availability.days
    .map((d) => WEEKDAY_NAMES[d])
    .join(", ");
  const visitorCurrentMinutes = visitorParts.hour * 60 + visitorParts.minute;

  return (
    <div className="os-scroll flex h-full min-h-0 flex-col justify-between overflow-y-auto bg-[var(--bg)] p-5 text-[var(--text)]">
      <div className="mx-auto w-full max-w-2xl space-y-5">
        {/* Header Offset Summary */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ClockIcon size={15} className="text-[var(--text-2)]" aria-hidden="true" />
            <h2 className="text-[16px] font-semibold text-[var(--text)]">
              World Clock
            </h2>
          </div>

          <span className="os-tag text-[12px]">{offsetSummary.description}</span>
        </div>

        {/* Side-by-Side Analog + Digital Clocks */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Dhaka (My time) */}
          <section className="os-card p-5 flex flex-col items-center text-center space-y-3">
            <div className="w-full flex items-center justify-between text-[12px]">
              <span className="os-sidebar-header">My time</span>
              <span className="text-[var(--text-2)]">{dhakaShort}</span>
            </div>

            <AnalogClockFace
              hour={dhakaParts.hour}
              minute={dhakaParts.minute}
              second={dhakaParts.second}
              label={`Analog clock for Dhaka showing ${dhakaDigital}`}
            />

            <div className="space-y-0.5">
              <p
                suppressHydrationWarning
                className="text-[26px] font-light tabular-nums text-[var(--text)]"
              >
                {secondNow ? dhakaDigital : "--:--:--"}
              </p>
              <p className="text-[13px] font-semibold text-[var(--text)]">
                Dhaka
              </p>
              <p suppressHydrationWarning className="text-[11px] text-[var(--text-2)]">
                {availability.timezone} · {dhakaDateLabel}
              </p>
            </div>
          </section>

          {/* Visitor Local Time (Your time) */}
          <section className="os-card p-5 flex flex-col items-center text-center space-y-3">
            <div className="w-full flex items-center justify-between text-[12px]">
              <span className="os-sidebar-header">Your time</span>
              <span className="text-[var(--text-2)]">{visitorShort}</span>
            </div>

            <AnalogClockFace
              hour={visitorParts.hour}
              minute={visitorParts.minute}
              second={visitorParts.second}
              label={`Analog clock for ${visitorCityLabel} showing ${visitorDigital}`}
            />

            <div className="space-y-0.5">
              <p
                suppressHydrationWarning
                className="text-[26px] font-light tabular-nums text-[var(--text)]"
              >
                {secondNow ? visitorDigital : "--:--:--"}
              </p>
              <p className="text-[13px] font-semibold text-[var(--text)]">
                {visitorCityLabel}
              </p>
              <p suppressHydrationWarning className="text-[11px] text-[var(--text-2)]">
                {visitorZone} · {visitorDateLabel}
              </p>
            </div>
          </section>
        </div>

        {/* 24-Hour Working Hours Overlap Bar */}
        <section aria-label="24-hour call overlap" className="os-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[15px] font-semibold text-[var(--text)]">
                {bestCallWindow
                  ? `Best time to call: ${formatMinutesHHMM(bestCallWindow.start)} to ${formatMinutesHHMM(bestCallWindow.end)} your time`
                  : "No direct daytime overlap today"}
              </p>
              <p className="mt-0.5 text-[12px] text-[var(--text-2)]">
                Working days: {workingDaysText} ({availability.start}–{availability.end}{" "}
                {availability.timezone})
              </p>
            </div>

            <button
              type="button"
              onClick={() => openApp("calendar")}
              className="os-btn-primary os-focus-ring inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px]"
            >
              <CalendarCheck size={13} aria-hidden="true" />
              Open Calendar
            </button>
          </div>

          {/* 24-Hour Timeline Bar (00:00 to 24:00 Visitor Time) */}
          <div className="space-y-1.5">
            <div className="relative h-7 w-full overflow-hidden rounded-[6px] bg-[var(--fill)]">
              {/* Visitor daytime span (08:00 - 21:00) */}
              <div
                style={{
                  left: `${(VISITOR_DAYTIME_START / 1440) * 100}%`,
                  width: `${((VISITOR_DAYTIME_END - VISITOR_DAYTIME_START) / 1440) * 100}%`,
                }}
                className="absolute top-0 bottom-0 bg-[var(--fill-hover)]"
                title="Your daytime (08:00–21:00)"
              />

              {/* My working hours projected in visitor time */}
              {myWorkInVisitorDay.map((seg, idx) => (
                <div
                  key={`work-${idx}`}
                  style={{
                    left: `${(seg.start / 1440) * 100}%`,
                    width: `${Math.max(1, ((seg.end - seg.start) / 1440) * 100)}%`,
                  }}
                  className="os-cal-avail-block absolute top-0 bottom-0"
                  title="Nafij working hours in your time zone"
                />
              ))}

              {/* Overlap highlight */}
              {overlapSegments.map((seg, idx) => (
                <div
                  key={`overlap-${idx}`}
                  style={{
                    left: `${(seg.start / 1440) * 100}%`,
                    width: `${Math.max(1, ((seg.end - seg.start) / 1440) * 100)}%`,
                  }}
                  className="absolute top-0 bottom-0 bg-[var(--accent)] opacity-85"
                  title={`Overlap: ${formatMinutesHHMM(seg.start)}–${formatMinutesHHMM(seg.end)}`}
                />
              ))}

              {/* Current Visitor Time Indicator */}
              {secondNow && (
                <div
                  aria-hidden="true"
                  style={{ left: `${(visitorCurrentMinutes / 1440) * 100}%` }}
                  className="absolute top-0 bottom-0 z-10 w-[1.5px] bg-[var(--error)]"
                />
              )}
            </div>

            <div className="flex items-center justify-between text-[10px] text-[var(--text-3)] tabular-nums">
              <span>00:00</span>
              <span>06:00</span>
              <span>12:00</span>
              <span>18:00</span>
              <span>24:00</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-[11px] text-[var(--text-2)]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-[2px] bg-[var(--fill-hover)] border border-[var(--separator)]" />
              Your daytime (08:00–21:00)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="os-cal-avail-block h-2.5 w-2.5 rounded-[2px]" />
              Dhaka hours
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-[2px] bg-[var(--accent)]" />
              Best call overlap
            </span>
          </div>
        </section>
      </div>
    </div>
  );
}
