export interface ZonedDateParts {
  year: number;
  month: number; // 1..12
  day: number; // 1..31
  weekday: number; // 0 = Sun .. 6 = Sat
  hour: number; // 0..23
  minute: number; // 0..59
  second: number; // 0..59
  dateKey: string; // YYYY-MM-DD
}

export interface LocalAvailabilitySegment {
  dateKey: string;
  startMinutes: number; // 0..1440
  endMinutes: number; // 0..1440
  startLabel: string;
  endLabel: string;
}

const WEEKDAY_SHORT_MAP: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

export function formatMinutesHHMM(totalMinutes: number): string {
  const clamped = Math.max(0, Math.min(1440, Math.round(totalMinutes)));
  const h = Math.floor(clamped / 60) % 24;
  const m = clamped % 60;
  return `${pad2(h)}:${pad2(m)}`;
}

export function parseHHMM(value: string): number {
  const [hStr, mStr] = value.split(":");
  const h = Number.parseInt(hStr ?? "0", 10);
  const m = Number.parseInt(mStr ?? "0", 10);
  return Math.max(0, Math.min(1440, h * 60 + m));
}

export function getVisitorTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
}

export function getZonedDateParts(date: Date, timeZone: string): ZonedDateParts {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });

  const parts = formatter.formatToParts(date);
  let year = 2026;
  let month = 1;
  let day = 1;
  let weekday = 0;
  let hour = 0;
  let minute = 0;
  let second = 0;

  for (const part of parts) {
    if (part.type === "year") year = Number.parseInt(part.value, 10);
    else if (part.type === "month") month = Number.parseInt(part.value, 10);
    else if (part.type === "day") day = Number.parseInt(part.value, 10);
    else if (part.type === "weekday") weekday = WEEKDAY_SHORT_MAP[part.value] ?? 0;
    else if (part.type === "hour") {
      const parsed = Number.parseInt(part.value, 10);
      hour = parsed === 24 ? 0 : parsed;
    } else if (part.type === "minute") minute = Number.parseInt(part.value, 10);
    else if (part.type === "second") second = Number.parseInt(part.value, 10);
  }

  return {
    year,
    month,
    day,
    weekday,
    hour,
    minute,
    second,
    dateKey: `${year}-${pad2(month)}-${pad2(day)}`,
  };
}

/**
 * Returns the UTC offset in minutes for `timeZone` at instant `date`
 * (e.g. Asia/Dhaka => +360).
 */
export function getTimeZoneOffsetMinutes(date: Date, timeZone: string): number {
  const p = getZonedDateParts(date, timeZone);
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  const utcSeconds = Math.floor(date.getTime() / 1000) * 1000;
  return Math.round((asUtc - utcSeconds) / 60000);
}

/**
 * Converts a wall-clock date+time in `sourceZone` to a UTC Date instance.
 */
export function zonedWallClockToUtcDate(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  sourceZone: string
): Date {
  const naiveUtc = Date.UTC(year, month - 1, day, hour, minute, 0);
  const firstGuess = new Date(naiveUtc);
  const offset1 = getTimeZoneOffsetMinutes(firstGuess, sourceZone);
  const refined = new Date(naiveUtc - offset1 * 60000);
  const offset2 = getTimeZoneOffsetMinutes(refined, sourceZone);
  if (offset2 !== offset1) {
    return new Date(naiveUtc - offset2 * 60000);
  }
  return refined;
}

export function getShortTimeZoneLabel(date: Date, timeZone: string): string {
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone,
      timeZoneName: "short",
    }).formatToParts(date);
    return parts.find((p) => p.type === "timeZoneName")?.value ?? timeZone;
  } catch {
    return timeZone;
  }
}

export function formatOffsetDifference(
  sourceZone: string,
  targetZone: string,
  referenceDate: Date = new Date()
): { diffMinutes: number; description: string } {
  const sourceOffset = getTimeZoneOffsetMinutes(referenceDate, sourceZone);
  const targetOffset = getTimeZoneOffsetMinutes(referenceDate, targetZone);
  const diffMinutes = sourceOffset - targetOffset;

  if (diffMinutes === 0) {
    return {
      diffMinutes: 0,
      description: `Same time zone (${getShortTimeZoneLabel(referenceDate, sourceZone)})`,
    };
  }

  const absMin = Math.abs(diffMinutes);
  const hrs = Math.floor(absMin / 60);
  const mins = absMin % 60;
  const amount =
    mins === 0
      ? `${hrs} ${hrs === 1 ? "hour" : "hours"}`
      : hrs === 0
        ? `${mins} minutes`
        : `${hrs}h ${mins}m`;

  return {
    diffMinutes,
    description:
      diffMinutes > 0
        ? `Dhaka is ${amount} ahead of you`
        : `Dhaka is ${amount} behind you`,
  };
}

function addDaysToYmd(
  year: number,
  month: number,
  day: number,
  deltaDays: number
): { year: number; month: number; day: number; weekday: number } {
  const d = new Date(Date.UTC(year, month - 1, day + deltaDays));
  return {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate(),
    weekday: d.getUTCDay(),
  };
}

/**
 * Generates availability segments projected into `displayZone` covering a date key range.
 * Handles timezone offsets that shift across midnight by splitting segments across days.
 */
export function buildAvailabilitySegmentsForDates(
  dateKeys: string[],
  sourceZone: string,
  displayZone: string,
  allowedDays: ReadonlyArray<number>,
  startHHMM: string,
  endHHMM: string
): Map<string, LocalAvailabilitySegment[]> {
  const result = new Map<string, LocalAvailabilitySegment[]>();
  if (dateKeys.length === 0) return result;

  const sorted = [...dateKeys].sort();
  const wantedSet = new Set(sorted);
  const [firstY, firstM, firstD] = sorted[0].split("-").map(Number);
  const [lastY, lastM, lastD] = sorted[sorted.length - 1].split("-").map(Number);

  const startMin = parseHHMM(startHHMM);
  const endMin = parseHHMM(endHHMM);
  if (endMin <= startMin) return result;

  const startHour = Math.floor(startMin / 60);
  const startMinute = startMin % 60;
  const endHour = Math.floor(endMin / 60);
  const endMinute = endMin % 60;

  // Check +-2 days around range to catch timezone shifts crossing day boundaries
  const startCursor = addDaysToYmd(firstY, firstM, firstD, -2);
  const endAnchorMs = Date.UTC(lastY, lastM - 1, lastD + 2);

  let cursor = startCursor;
  for (let guard = 0; guard < 420; guard += 1) {
    const cursorMs = Date.UTC(cursor.year, cursor.month - 1, cursor.day);
    if (cursorMs > endAnchorMs) break;

    if (allowedDays.includes(cursor.weekday)) {
      const utcStart = zonedWallClockToUtcDate(
        cursor.year,
        cursor.month,
        cursor.day,
        startHour,
        startMinute,
        sourceZone
      );
      const utcEnd = zonedWallClockToUtcDate(
        cursor.year,
        cursor.month,
        cursor.day,
        endHour,
        endMinute,
        sourceZone
      );

      const dispStart = getZonedDateParts(utcStart, displayZone);
      const dispEnd = getZonedDateParts(utcEnd, displayZone);
      const dispStartMin = dispStart.hour * 60 + dispStart.minute;
      const dispEndMin = dispEnd.hour * 60 + dispEnd.minute;

      if (dispStart.dateKey === dispEnd.dateKey) {
        if (wantedSet.has(dispStart.dateKey)) {
          const list = result.get(dispStart.dateKey) ?? [];
          list.push({
            dateKey: dispStart.dateKey,
            startMinutes: dispStartMin,
            endMinutes: dispEndMin,
            startLabel: formatMinutesHHMM(dispStartMin),
            endLabel: formatMinutesHHMM(dispEndMin),
          });
          result.set(dispStart.dateKey, list);
        }
      } else {
        if (wantedSet.has(dispStart.dateKey) && dispStartMin < 1440) {
          const list = result.get(dispStart.dateKey) ?? [];
          list.push({
            dateKey: dispStart.dateKey,
            startMinutes: dispStartMin,
            endMinutes: 1440,
            startLabel: formatMinutesHHMM(dispStartMin),
            endLabel: "24:00",
          });
          result.set(dispStart.dateKey, list);
        }
        if (wantedSet.has(dispEnd.dateKey) && dispEndMin > 0) {
          const list = result.get(dispEnd.dateKey) ?? [];
          list.push({
            dateKey: dispEnd.dateKey,
            startMinutes: 0,
            endMinutes: dispEndMin,
            startLabel: "00:00",
            endLabel: formatMinutesHHMM(dispEndMin),
          });
          result.set(dispEnd.dateKey, list);
        }
      }
    }

    cursor = addDaysToYmd(cursor.year, cursor.month, cursor.day, 1);
  }

  result.forEach((segs, k) => {
    segs.sort((a, b) => a.startMinutes - b.startMinutes);
    result.set(k, segs);
  });

  return result;
}
