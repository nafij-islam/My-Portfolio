"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import {
  CalendarCheck,
  Check,
  ChevronLeft,
  ChevronRight,
  Globe,
  PanelLeft,
  Search,
  X,
} from "lucide-react";

import { useIsMobileOS } from "@/components/os/useDeviceTier";
import { availability } from "@/data/availability";
import { profile } from "@/data/profile";
import { useSharedMinuteClock } from "@/lib/shared-clock";
import {
  buildAvailabilitySegmentsForDates,
  getShortTimeZoneLabel,
  getVisitorTimeZone,
  getZonedDateParts,
  type LocalAvailabilitySegment,
} from "@/lib/timezone-utils";
import { useOSStore } from "@/store/os-store";

type CalendarViewMode = "day" | "week" | "month" | "year";

interface SimpleYmd {
  year: number;
  month: number; // 1..12
  day: number; // 1..31
}

const WEEKDAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
const WEEKDAY_MINI = ["S", "M", "T", "W", "T", "F", "S"] as const;
const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

const HOURS = Array.from({ length: 24 }, (_, i) => i);
const HOUR_ROW_HEIGHT = 44;

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function toDateKey(d: SimpleYmd): string {
  return `${d.year}-${pad2(d.month)}-${pad2(d.day)}`;
}

function shiftDays(d: SimpleYmd, delta: number): SimpleYmd {
  const next = new Date(Date.UTC(d.year, d.month - 1, d.day + delta));
  return {
    year: next.getUTCFullYear(),
    month: next.getUTCMonth() + 1,
    day: next.getUTCDate(),
  };
}

function shiftMonths(d: SimpleYmd, deltaMonths: number): SimpleYmd {
  const targetMonthIndex = d.year * 12 + (d.month - 1) + deltaMonths;
  const year = Math.floor(targetMonthIndex / 12);
  const month = (targetMonthIndex % 12) + 1;
  const daysInTarget = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return {
    year,
    month,
    day: Math.min(d.day, daysInTarget),
  };
}

function getWeekdayOfYmd(d: SimpleYmd): number {
  return new Date(Date.UTC(d.year, d.month - 1, d.day)).getUTCDay();
}

function getDaysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function formatHourAxis(hour: number): string {
  if (hour === 0) return "12 AM";
  if (hour < 12) return `${hour} AM`;
  if (hour === 12) return "12 PM";
  return `${hour - 12} PM`;
}

export default function CalendarApp() {
  const openApp = useOSStore((s) => s.openApp);
  const isMobileOS = useIsMobileOS();
  const minuteNow = useSharedMinuteClock();

  const [visitorZone, setVisitorZone] = useState<string>("UTC");
  const [view, setView] = useState<CalendarViewMode>("month");
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(true);
  const [availabilityEnabled, setAvailabilityEnabled] = useState<boolean>(true);
  const [showInMyTimeZone, setShowInMyTimeZone] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [cursorDate, setCursorDate] = useState<SimpleYmd>({
    year: 2026,
    month: 12,
    day: 19,
  });

  const hasSyncedTodayRef = useRef(false);
  const weekScrollRef = useRef<HTMLDivElement>(null);
  const dayScrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setVisitorZone(getVisitorTimeZone());
    if (typeof window !== "undefined" && window.innerWidth < 768) {
      setSidebarOpen(false);
    }
  }, []);

  const displayTimeZone = showInMyTimeZone
    ? visitorZone
    : availability.timezone;

  const todayParts = useMemo(() => {
    if (!minuteNow) return null;
    return getZonedDateParts(minuteNow, displayTimeZone);
  }, [minuteNow, displayTimeZone]);

  useEffect(() => {
    if (todayParts && !hasSyncedTodayRef.current) {
      hasSyncedTodayRef.current = true;
      setCursorDate({
        year: todayParts.year,
        month: todayParts.month,
        day: todayParts.day,
      });
    }
  }, [todayParts]);

  // Scroll hourly grids to ~07:30 so daytime slots are centered cleanly
  useEffect(() => {
    if (view === "week" && weekScrollRef.current) {
      weekScrollRef.current.scrollTop = Math.max(0, 7.5 * HOUR_ROW_HEIGHT);
    } else if (view === "day" && dayScrollRef.current) {
      dayScrollRef.current.scrollTop = Math.max(0, 7.5 * HOUR_ROW_HEIGHT);
    }
  }, [view]);

  const todayKey = todayParts?.dateKey ?? "";
  const nowMinutesInZone = todayParts
    ? todayParts.hour * 60 + todayParts.minute
    : -1;

  const dhakaTzShort = useMemo(
    () =>
      getShortTimeZoneLabel(minuteNow ?? new Date(), availability.timezone),
    [minuteNow]
  );
  const visitorTzShort = useMemo(
    () => getShortTimeZoneLabel(minuteNow ?? new Date(), visitorZone),
    [minuteNow, visitorZone]
  );

  // Compute grid cells for the 6x7 Month grid (42 cells)
  const monthGridCells = useMemo(() => {
    const firstWeekday = getWeekdayOfYmd({
      year: cursorDate.year,
      month: cursorDate.month,
      day: 1,
    });
    const prevMonth = shiftMonths(
      { year: cursorDate.year, month: cursorDate.month, day: 1 },
      -1
    );
    const daysInPrev = getDaysInMonth(prevMonth.year, prevMonth.month);
    const daysInCurrent = getDaysInMonth(cursorDate.year, cursorDate.month);
    const nextMonth = shiftMonths(
      { year: cursorDate.year, month: cursorDate.month, day: 1 },
      1
    );

    const cells: Array<{
      ymd: SimpleYmd;
      dateKey: string;
      inCurrentMonth: boolean;
    }> = [];

    for (let i = firstWeekday - 1; i >= 0; i -= 1) {
      const ymd = {
        year: prevMonth.year,
        month: prevMonth.month,
        day: daysInPrev - i,
      };
      cells.push({ ymd, dateKey: toDateKey(ymd), inCurrentMonth: false });
    }
    for (let d = 1; d <= daysInCurrent; d += 1) {
      const ymd = { year: cursorDate.year, month: cursorDate.month, day: d };
      cells.push({ ymd, dateKey: toDateKey(ymd), inCurrentMonth: true });
    }
    let nextDay = 1;
    while (cells.length < 42) {
      const ymd = {
        year: nextMonth.year,
        month: nextMonth.month,
        day: nextDay,
      };
      cells.push({ ymd, dateKey: toDateKey(ymd), inCurrentMonth: false });
      nextDay += 1;
    }

    return cells;
  }, [cursorDate.month, cursorDate.year]);

  // 7 dates for Week View
  const weekDays = useMemo(() => {
    const weekday = getWeekdayOfYmd(cursorDate);
    const sunday = shiftDays(cursorDate, -weekday);
    return Array.from({ length: 7 }, (_, i) => {
      const ymd = shiftDays(sunday, i);
      return { ymd, dateKey: toDateKey(ymd), weekdayIndex: i };
    });
  }, [cursorDate]);

  // Visible date keys for availability computation
  const visibleDateKeys = useMemo(() => {
    if (view === "year") {
      const keys: string[] = [];
      for (let m = 1; m <= 12; m += 1) {
        const count = getDaysInMonth(cursorDate.year, m);
        for (let d = 1; d <= count; d += 1) {
          keys.push(`${cursorDate.year}-${pad2(m)}-${pad2(d)}`);
        }
      }
      return keys;
    }
    if (view === "week") {
      return weekDays.map((d) => d.dateKey);
    }
    if (view === "day") {
      return [toDateKey(cursorDate)];
    }
    return monthGridCells.map((c) => c.dateKey);
  }, [view, cursorDate, weekDays, monthGridCells]);

  const rawAvailabilityMap = useMemo(() => {
    if (!availabilityEnabled) return new Map<string, LocalAvailabilitySegment[]>();
    return buildAvailabilitySegmentsForDates(
      visibleDateKeys,
      availability.timezone,
      displayTimeZone,
      availability.days,
      availability.start,
      availability.end
    );
  }, [availabilityEnabled, visibleDateKeys, displayTimeZone]);

  // Apply search filtering against availability blocks
  const normalizedSearch = searchQuery.trim().toLowerCase();
  const availabilityMap = useMemo(() => {
    if (!normalizedSearch) return rawAvailabilityMap;
    const filtered = new Map<string, LocalAvailabilitySegment[]>();
    rawAvailabilityMap.forEach((segments, dateKey) => {
      const [y, m, d] = dateKey.split("-").map(Number);
      const weekdayLabel =
        WEEKDAY_SHORT[new Date(Date.UTC(y, m - 1, d)).getUTCDay()] ?? "";
      const monthLabel = MONTH_NAMES[(m ?? 1) - 1] ?? "";

      const matching = segments.filter((seg) => {
        const haystack =
          `${availability.note} available call ${seg.startLabel} ${seg.endLabel} ${weekdayLabel} ${monthLabel} ${displayTimeZone}`.toLowerCase();
        return haystack.includes(normalizedSearch);
      });
      if (matching.length > 0) {
        filtered.set(dateKey, matching);
      }
    });
    return filtered;
  }, [rawAvailabilityMap, normalizedSearch, displayTimeZone]);

  const jumpToday = useCallback(() => {
    if (todayParts) {
      setCursorDate({
        year: todayParts.year,
        month: todayParts.month,
        day: todayParts.day,
      });
    } else {
      const now = new Date();
      const parts = getZonedDateParts(now, displayTimeZone);
      setCursorDate({ year: parts.year, month: parts.month, day: parts.day });
    }
  }, [todayParts, displayTimeZone]);

  const navigateStep = useCallback(
    (direction: -1 | 1) => {
      setCursorDate((prev) => {
        if (view === "day") return shiftDays(prev, direction);
        if (view === "week") return shiftDays(prev, direction * 7);
        if (view === "month") return shiftMonths(prev, direction);
        return { ...prev, year: prev.year + direction };
      });
    },
    [view]
  );

  const handleContainerKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement;
    if (
      target.tagName === "INPUT" ||
      target.tagName === "TEXTAREA" ||
      target.isContentEditable
    ) {
      return;
    }

    const key = event.key;
    if (key === "1") {
      event.preventDefault();
      setView("day");
    } else if (key === "2") {
      event.preventDefault();
      setView("week");
    } else if (key === "3") {
      event.preventDefault();
      setView("month");
    } else if (key === "4") {
      event.preventDefault();
      setView("year");
    } else if (key.toLowerCase() === "t") {
      event.preventDefault();
      jumpToday();
    } else if (key === "ArrowLeft") {
      event.preventDefault();
      if (view === "month") {
        setCursorDate((prev) => shiftDays(prev, -1));
      } else {
        navigateStep(-1);
      }
    } else if (key === "ArrowRight") {
      event.preventDefault();
      if (view === "month") {
        setCursorDate((prev) => shiftDays(prev, 1));
      } else {
        navigateStep(1);
      }
    } else if (key === "ArrowUp") {
      event.preventDefault();
      setCursorDate((prev) => {
        if (view === "month") return shiftDays(prev, -7);
        if (view === "year") return shiftMonths(prev, -3);
        return shiftDays(prev, -1);
      });
    } else if (key === "ArrowDown") {
      event.preventDefault();
      setCursorDate((prev) => {
        if (view === "month") return shiftDays(prev, 7);
        if (view === "year") return shiftMonths(prev, 3);
        return shiftDays(prev, 1);
      });
    }
  };

  // Dynamic toolbar title: primary text label + secondary year
  const titleParts = useMemo(() => {
    const monthName = MONTH_NAMES[cursorDate.month - 1] ?? "";
    if (view === "year") {
      return { primary: "Year", year: String(cursorDate.year) };
    }
    if (view === "day") {
      const wd = WEEKDAY_SHORT[getWeekdayOfYmd(cursorDate)] ?? "";
      return {
        primary: `${wd}, ${monthName.slice(0, 3)} ${cursorDate.day}`,
        year: String(cursorDate.year),
      };
    }
    if (view === "week") {
      const first = weekDays[0]?.ymd ?? cursorDate;
      const last = weekDays[6]?.ymd ?? cursorDate;
      const firstMon = MONTH_NAMES[first.month - 1]?.slice(0, 3) ?? "";
      const lastMon = MONTH_NAMES[last.month - 1]?.slice(0, 3) ?? "";
      const rangeLabel =
        first.month === last.month
          ? `${MONTH_NAMES[first.month - 1]} ${first.day}–${last.day}`
          : `${firstMon} ${first.day} – ${lastMon} ${last.day}`;
      return { primary: rangeLabel, year: String(last.year) };
    }
    return { primary: monthName, year: String(cursorDate.year) };
  }, [cursorDate, view, weekDays]);

  const hasBookingUrl = Boolean(profile.bookingUrl && profile.bookingUrl.trim());
  const selectedDateKey = toDateKey(cursorDate);
  const effectiveSidebarOpen = !isMobileOS && sidebarOpen;

  return (
    <div
      tabIndex={-1}
      onKeyDown={handleContainerKeyDown}
      className="flex h-full min-h-0 flex-col bg-[var(--bg)] text-[var(--text)] outline-none"
    >
      {/* Apple Calendar Top Toolbar */}
      <div className="shrink-0 border-b border-[var(--separator)] px-3 py-2 flex flex-wrap items-center justify-between gap-2">
        {/* Left: Sidebar Toggle + Date Title + Arrows/Today */}
        <div className="flex items-center gap-2 min-w-0">
          {!isMobileOS && (
            <button
              type="button"
              onClick={() => setSidebarOpen((v) => !v)}
              aria-label={sidebarOpen ? "Hide sidebar" : "Show sidebar"}
              aria-pressed={sidebarOpen}
              className="os-btn-secondary os-focus-ring inline-flex h-7 w-7 items-center justify-center p-0"
            >
              <PanelLeft size={14} aria-hidden="true" />
            </button>
          )}

          <h2 className="text-[16px] font-semibold tracking-tight truncate pr-1">
            <span>{titleParts.primary}</span>{" "}
            <span className="font-normal text-[var(--text-2)]">{titleParts.year}</span>
          </h2>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => navigateStep(-1)}
              aria-label="Previous"
              className="os-btn-secondary os-focus-ring inline-flex h-7 w-7 items-center justify-center p-0"
            >
              <ChevronLeft size={14} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={jumpToday}
              className="os-btn-secondary os-focus-ring h-7 px-2.5 text-[12px]"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => navigateStep(1)}
              aria-label="Next"
              className="os-btn-secondary os-focus-ring inline-flex h-7 w-7 items-center justify-center p-0"
            >
              <ChevronRight size={14} aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Center: Day | Week | Month | Year Segmented Control */}
        <div
          role="tablist"
          aria-label="Calendar view mode"
          className="os-segmented inline-flex items-center"
        >
          {(["day", "week", "month", "year"] as const).map((mode, idx) => {
            const label = mode.charAt(0).toUpperCase() + mode.slice(1);
            const active = view === mode;
            return (
              <button
                key={mode}
                type="button"
                role="tab"
                aria-selected={active}
                data-active={active ? "true" : "false"}
                title={`${label} view (${idx + 1})`}
                onClick={() => setView(mode)}
                className="os-segmented-item os-focus-ring rounded-[5px] px-2.5 py-1 text-[12px] font-medium text-[var(--text-2)] hover:text-[var(--text)] transition-colors"
              >
                {label}
              </button>
            );
          })}
        </div>

        {/* Right: Search Field */}
        <div className="relative flex items-center w-full sm:w-48">
          <Search
            size={13}
            className="pointer-events-none absolute left-2.5 text-[var(--text-3)]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search availability"
            aria-label="Search calendar availability"
            className="os-input w-full h-7 pl-7 pr-6 text-[12px]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Clear search"
              className="os-focus-ring absolute right-1.5 rounded p-0.5 text-[var(--text-3)] hover:text-[var(--text)]"
            >
              <X size={12} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Main Workspace */}
      <div className="flex flex-1 min-h-0 overflow-hidden">
        {/* Collapsible Sidebar */}
        {effectiveSidebarOpen && (
          <aside className="os-sidebar w-56 shrink-0 flex flex-col justify-between p-3 overflow-y-auto os-scroll">
            <div className="space-y-5">
              {/* Mini Month Navigator */}
              <div className="space-y-2">
                <div className="flex items-center justify-between px-1">
                  <span className="text-[12px] font-semibold text-[var(--text)]">
                    {MONTH_NAMES[cursorDate.month - 1]} {cursorDate.year}
                  </span>
                  <div className="flex items-center gap-0.5">
                    <button
                      type="button"
                      onClick={() => setCursorDate((p) => shiftMonths(p, -1))}
                      aria-label="Previous month in mini calendar"
                      className="os-focus-ring rounded p-1 text-[var(--text-2)] hover:bg-[var(--fill)]"
                    >
                      <ChevronLeft size={12} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setCursorDate((p) => shiftMonths(p, 1))}
                      aria-label="Next month in mini calendar"
                      className="os-focus-ring rounded p-1 text-[var(--text-2)] hover:bg-[var(--fill)]"
                    >
                      <ChevronRight size={12} aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-7 gap-0.5 text-center text-[10px] font-medium text-[var(--text-3)]">
                  {WEEKDAY_MINI.map((wd, i) => (
                    <span key={`${wd}-${i}`}>{wd}</span>
                  ))}
                </div>

                <div className="grid grid-cols-7 gap-0.5 text-center text-[11px] tabular-nums">
                  {monthGridCells.map((cell) => {
                    const isToday = cell.dateKey === todayKey;
                    const isSelected = cell.dateKey === selectedDateKey;
                    return (
                      <button
                        key={`mini-${cell.dateKey}`}
                        type="button"
                        onClick={() => setCursorDate(cell.ymd)}
                        aria-label={`Select ${cell.dateKey}`}
                        aria-pressed={isSelected}
                        className={`os-focus-ring mx-auto flex h-6 w-6 items-center justify-center rounded-full transition-colors ${
                          isToday
                            ? "os-cal-today font-semibold"
                            : isSelected
                              ? "bg-[var(--accent)] text-primary-foreground font-semibold"
                              : cell.inCurrentMonth
                                ? "text-[var(--text)] hover:bg-[var(--fill)]"
                                : "text-[var(--text-3)] hover:bg-[var(--fill)]"
                        }`}
                      >
                        {cell.ymd.day}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Calendars Section */}
              <div className="space-y-1.5">
                <p className="os-sidebar-header px-1">Calendars</p>
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={availabilityEnabled}
                  onClick={() => setAvailabilityEnabled((v) => !v)}
                  className="os-sidebar-row os-focus-ring flex w-full items-center gap-2 px-2 py-1.5 text-left"
                >
                  <span
                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border transition-colors ${
                      availabilityEnabled
                        ? "border-transparent bg-[var(--accent)] text-primary-foreground"
                        : "border-[var(--separator)] bg-transparent"
                    }`}
                  >
                    {availabilityEnabled && <Check size={11} aria-hidden="true" />}
                  </span>
                  <span className="truncate font-medium text-[var(--text)]">
                    Availability
                  </span>
                </button>
              </div>
            </div>

            {/* Bottom Book a Call CTA */}
            <div className="pt-3 border-t border-[var(--separator)] space-y-2">
              {hasBookingUrl ? (
                <a
                  href={profile.bookingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="os-btn-primary os-focus-ring flex min-h-[34px] w-full items-center justify-center gap-1.5 px-3 py-1.5"
                >
                  <CalendarCheck size={14} aria-hidden="true" />
                  Book a call
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => openApp("mail")}
                  className="os-btn-primary os-focus-ring flex min-h-[34px] w-full items-center justify-center gap-1.5 px-3 py-1.5"
                >
                  <CalendarCheck size={14} aria-hidden="true" />
                  Book a call
                </button>
              )}
            </div>
          </aside>
        )}

        {/* Right Content Area */}
        <div className="flex flex-1 min-w-0 flex-col overflow-hidden">
          {/* Time Zone Toggle & Dual Zone Display Bar */}
          <div className="shrink-0 border-b border-[var(--separator)] px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-[12px] bg-[var(--bg)]">
            <div className="flex flex-wrap items-center gap-2 min-w-0 text-[var(--text-2)]">
              <Globe size={13} className="shrink-0 text-[var(--text-2)]" aria-hidden="true" />
              <span>
                My time:{" "}
                <strong className="font-medium text-[var(--text)]">
                  {availability.timezone} ({dhakaTzShort})
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Your time:{" "}
                <strong className="font-medium text-[var(--text)]">
                  {visitorZone} ({visitorTzShort})
                </strong>
              </span>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                role="switch"
                aria-checked={showInMyTimeZone}
                onClick={() => setShowInMyTimeZone((v) => !v)}
                className="os-focus-ring inline-flex items-center gap-2 rounded-[6px] px-1 py-0.5 text-[12px] font-medium text-[var(--text)]"
              >
                <span>Show in my time zone</span>
                <span
                  aria-hidden="true"
                  className={`relative inline-flex h-4 w-7 items-center rounded-full transition-colors ${
                    showInMyTimeZone ? "bg-[var(--accent)]" : "bg-[var(--fill-hover)]"
                  }`}
                >
                  <span
                    className={`inline-block h-3 w-3 rounded-full bg-white transition-transform ${
                      showInMyTimeZone ? "translate-x-3.5" : "translate-x-0.5"
                    }`}
                  />
                </span>
              </button>

              {isMobileOS &&
                (hasBookingUrl ? (
                  <a
                    href={profile.bookingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="os-btn-primary os-focus-ring inline-flex items-center px-2.5 py-1 text-[11px]"
                  >
                    Book a call
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => openApp("mail")}
                    className="os-btn-primary os-focus-ring inline-flex items-center px-2.5 py-1 text-[11px]"
                  >
                    Book a call
                  </button>
                ))}
            </div>
          </div>

          {normalizedSearch && availabilityMap.size === 0 && (
            <div className="shrink-0 border-b border-[var(--separator)] px-4 py-1.5 text-[12px] text-[var(--text-2)]">
              No availability matches &ldquo;{searchQuery.trim()}&rdquo;.
            </div>
          )}

          {/* MONTH VIEW */}
          {view === "month" && (
            <div
              role="grid"
              aria-label={`${MONTH_NAMES[cursorDate.month - 1]} ${cursorDate.year}`}
              className="flex flex-1 min-h-0 flex-col overflow-hidden"
            >
              <div
                role="row"
                className="grid grid-cols-7 border-b border-[var(--separator)] text-right text-[11px] font-medium text-[var(--text-2)]"
              >
                {WEEKDAY_SHORT.map((dayName) => (
                  <div
                    key={dayName}
                    role="columnheader"
                    className="px-2 py-1.5 border-r last:border-r-0 border-[var(--separator)]"
                  >
                    {dayName}
                  </div>
                ))}
              </div>

              <div className="grid flex-1 min-h-0 grid-cols-7 grid-rows-6">
                {monthGridCells.map((cell) => {
                  const isToday = cell.dateKey === todayKey;
                  const isSelected = cell.dateKey === selectedDateKey;
                  const segments = availabilityMap.get(cell.dateKey) ?? [];

                  return (
                    <div
                      key={cell.dateKey}
                      role="gridcell"
                      aria-selected={isSelected}
                      tabIndex={isSelected ? 0 : -1}
                      onClick={() => setCursorDate(cell.ymd)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setCursorDate(cell.ymd);
                        }
                      }}
                      className={`os-focus-ring flex flex-col justify-between border-b border-r border-[var(--separator)] p-1.5 text-left transition-colors cursor-pointer overflow-hidden ${
                        isSelected
                          ? "bg-[var(--fill)]"
                          : isToday
                            ? "os-cal-today-col"
                            : "hover:bg-[var(--fill)]"
                      }`}
                    >
                      <div className="flex items-center justify-end">
                        <span
                          className={`inline-flex h-5 min-w-[20px] items-center justify-center rounded-full px-1 text-[11px] tabular-nums ${
                            isToday
                              ? "os-cal-today font-semibold"
                              : cell.inCurrentMonth
                                ? "font-medium text-[var(--text)]"
                                : "text-[var(--text-3)]"
                          }`}
                        >
                          {cell.ymd.day}
                        </span>
                      </div>

                      <div className="mt-1 space-y-0.5 overflow-hidden">
                        {segments.map((seg, idx) => (
                          <div
                            key={`${seg.dateKey}-${idx}`}
                            className="os-cal-avail-block rounded-[4px] px-1.5 py-0.5 text-[10px] leading-tight text-[var(--text)] truncate"
                            title={`${seg.startLabel}–${seg.endLabel} ${availability.note}`}
                          >
                            <span className="font-medium tabular-nums">
                              {seg.startLabel}
                            </span>{" "}
                            <span className="text-[var(--text-2)]">
                              {availability.note}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* WEEK VIEW */}
          {view === "week" && (
            <div
              role="grid"
              aria-label="Week schedule view"
              className="flex flex-1 min-h-0 flex-col overflow-hidden"
            >
              {/* Day Column Headers */}
              <div
                role="row"
                className="grid grid-cols-[54px_repeat(7,minmax(0,1fr))] border-b border-[var(--separator)] shrink-0"
              >
                <div className="border-r border-[var(--separator)] p-2 text-[10px] text-[var(--text-3)]">
                  {displayTimeZone.split("/").pop()?.replace(/_/g, " ") ?? "TZ"}
                </div>
                {weekDays.map((dayObj) => {
                  const isToday = dayObj.dateKey === todayKey;
                  const isSelected = dayObj.dateKey === selectedDateKey;
                  return (
                    <button
                      key={dayObj.dateKey}
                      type="button"
                      role="columnheader"
                      onClick={() => setCursorDate(dayObj.ymd)}
                      className={`os-focus-ring flex items-center justify-center gap-1 border-r last:border-r-0 border-[var(--separator)] py-1.5 text-[12px] transition-colors ${
                        isSelected ? "bg-[var(--fill)]" : ""
                      }`}
                    >
                      <span className="text-[var(--text-2)]">
                        {WEEKDAY_SHORT[dayObj.weekdayIndex]}
                      </span>
                      <span
                        className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-[11px] tabular-nums ${
                          isToday
                            ? "os-cal-today font-semibold"
                            : "font-semibold text-[var(--text)]"
                        }`}
                      >
                        {dayObj.ymd.day}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* 24-Hour Scrollable Grid */}
              <div
                ref={weekScrollRef}
                className="os-scroll flex-1 min-h-0 overflow-y-auto"
              >
                <div className="grid grid-cols-[54px_repeat(7,minmax(0,1fr))] relative">
                  {/* Hour Labels Axis */}
                  <div className="border-r border-[var(--separator)]">
                    {HOURS.map((hour) => (
                      <div
                        key={hour}
                        style={{ height: HOUR_ROW_HEIGHT }}
                        className="relative pr-1.5 text-right text-[10px] text-[var(--text-3)] tabular-nums"
                      >
                        <span className="-top-2 relative">
                          {hour > 0 ? formatHourAxis(hour) : ""}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* 7 Day Columns */}
                  {weekDays.map((dayObj) => {
                    const isToday = dayObj.dateKey === todayKey;
                    const segments = availabilityMap.get(dayObj.dateKey) ?? [];

                    return (
                      <div
                        key={`col-${dayObj.dateKey}`}
                        role="gridcell"
                        aria-selected={dayObj.dateKey === selectedDateKey}
                        onClick={() => setCursorDate(dayObj.ymd)}
                        style={{ height: HOURS.length * HOUR_ROW_HEIGHT }}
                        className={`relative border-r last:border-r-0 border-[var(--separator)] ${
                          isToday ? "os-cal-today-col" : ""
                        }`}
                      >
                        {HOURS.map((hour) => (
                          <div
                            key={hour}
                            style={{ height: HOUR_ROW_HEIGHT }}
                            className="border-b border-[var(--separator)]"
                          />
                        ))}

                        {/* Shaded Availability Blocks */}
                        {segments.map((seg, idx) => {
                          const topPx = (seg.startMinutes / 60) * HOUR_ROW_HEIGHT;
                          const heightPx = Math.max(
                            22,
                            ((seg.endMinutes - seg.startMinutes) / 60) *
                              HOUR_ROW_HEIGHT
                          );
                          return (
                            <div
                              key={`${seg.dateKey}-${idx}`}
                              style={{ top: topPx, height: heightPx }}
                              className="os-cal-avail-block absolute inset-x-1 rounded-[5px] px-1.5 py-1 text-[11px] overflow-hidden"
                            >
                              <p className="font-semibold text-[var(--text)] truncate">
                                {availability.note}
                              </p>
                              <p className="text-[10px] text-[var(--text-2)] tabular-nums">
                                {seg.startLabel}–{seg.endLabel}
                              </p>
                            </div>
                          );
                        })}

                        {/* Red Current-Time Line with Dot */}
                        {isToday && nowMinutesInZone >= 0 && (
                          <div
                            aria-hidden="true"
                            style={{
                              top: (nowMinutesInZone / 60) * HOUR_ROW_HEIGHT,
                            }}
                            className="pointer-events-none absolute left-0 right-0 z-10 flex items-center"
                          >
                            <span className="-ml-1 h-2 w-2 rounded-full bg-[var(--error)]" />
                            <span className="h-[1.5px] flex-1 bg-[var(--error)]" />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* DAY VIEW */}
          {view === "day" && (
            <div className="flex flex-1 min-h-0 flex-col overflow-hidden">
              <div className="border-b border-[var(--separator)] px-4 py-2 flex items-center justify-between">
                <div className="flex items-center gap-2 text-[13px]">
                  <span className="text-[var(--text-2)]">
                    {WEEKDAY_SHORT[getWeekdayOfYmd(cursorDate)]}
                  </span>
                  <span
                    className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-[12px] tabular-nums ${
                      selectedDateKey === todayKey
                        ? "os-cal-today font-semibold"
                        : "font-semibold text-[var(--text)]"
                    }`}
                  >
                    {cursorDate.day}
                  </span>
                </div>
                <span className="text-[11px] text-[var(--text-2)]">
                  {(availabilityMap.get(selectedDateKey) ?? []).length > 0
                    ? availability.note
                    : "No scheduled blocks"}
                </span>
              </div>

              <div
                ref={dayScrollRef}
                className="os-scroll flex-1 min-h-0 overflow-y-auto"
              >
                <div className="grid grid-cols-[64px_minmax(0,1fr)] relative">
                  <div className="border-r border-[var(--separator)]">
                    {HOURS.map((hour) => (
                      <div
                        key={hour}
                        style={{ height: HOUR_ROW_HEIGHT }}
                        className="relative pr-2 text-right text-[11px] text-[var(--text-3)] tabular-nums"
                      >
                        <span className="-top-2 relative">
                          {hour > 0 ? formatHourAxis(hour) : ""}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div
                    style={{ height: HOURS.length * HOUR_ROW_HEIGHT }}
                    className={`relative ${
                      selectedDateKey === todayKey ? "os-cal-today-col" : ""
                    }`}
                  >
                    {HOURS.map((hour) => (
                      <div
                        key={hour}
                        style={{ height: HOUR_ROW_HEIGHT }}
                        className="border-b border-[var(--separator)]"
                      />
                    ))}

                    {(availabilityMap.get(selectedDateKey) ?? []).map(
                      (seg, idx) => {
                        const topPx = (seg.startMinutes / 60) * HOUR_ROW_HEIGHT;
                        const heightPx = Math.max(
                          28,
                          ((seg.endMinutes - seg.startMinutes) / 60) *
                            HOUR_ROW_HEIGHT
                        );
                        return (
                          <div
                            key={`${seg.dateKey}-${idx}`}
                            style={{ top: topPx, height: heightPx }}
                            className="os-cal-avail-block absolute inset-x-3 rounded-[6px] px-3 py-2 text-[12px]"
                          >
                            <p className="font-semibold text-[var(--text)]">
                              {availability.note}
                            </p>
                            <p className="mt-0.5 text-[11px] text-[var(--text-2)] tabular-nums">
                              {seg.startLabel}–{seg.endLabel} ({displayTimeZone})
                            </p>
                          </div>
                        );
                      }
                    )}

                    {selectedDateKey === todayKey && nowMinutesInZone >= 0 && (
                      <div
                        aria-hidden="true"
                        style={{
                          top: (nowMinutesInZone / 60) * HOUR_ROW_HEIGHT,
                        }}
                        className="pointer-events-none absolute left-0 right-0 z-10 flex items-center"
                      >
                        <span className="-ml-1 h-2 w-2 rounded-full bg-[var(--error)]" />
                        <span className="h-[1.5px] flex-1 bg-[var(--error)]" />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* YEAR VIEW */}
          {view === "year" && (
            <div
              role="grid"
              aria-label={`Year ${cursorDate.year}`}
              className="os-scroll flex-1 min-h-0 overflow-y-auto p-4"
            >
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                {MONTH_NAMES.map((monthName, monthIdx) => {
                  const monthNum = monthIdx + 1;
                  const firstDay = getWeekdayOfYmd({
                    year: cursorDate.year,
                    month: monthNum,
                    day: 1,
                  });
                  const totalDays = getDaysInMonth(cursorDate.year, monthNum);
                  const blanks = Array.from({ length: firstDay }, (_, i) => i);
                  const days = Array.from({ length: totalDays }, (_, i) => i + 1);

                  return (
                    <div
                      key={monthName}
                      className="os-card p-3 space-y-2"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setCursorDate({
                            year: cursorDate.year,
                            month: monthNum,
                            day: 1,
                          });
                          setView("month");
                        }}
                        className="os-focus-ring rounded text-[13px] font-semibold text-[var(--error)] hover:underline"
                      >
                        {monthName}
                      </button>

                      <div className="grid grid-cols-7 gap-0.5 text-center text-[9px] text-[var(--text-3)]">
                        {WEEKDAY_MINI.map((w, idx) => (
                          <span key={`${w}-${idx}`}>{w}</span>
                        ))}
                      </div>

                      <div className="grid grid-cols-7 gap-0.5 text-center text-[10px] tabular-nums">
                        {blanks.map((b) => (
                          <span key={`b-${b}`} />
                        ))}
                        {days.map((d) => {
                          const key = `${cursorDate.year}-${pad2(monthNum)}-${pad2(d)}`;
                          const isToday = key === todayKey;
                          const hasAvail = (availabilityMap.get(key) ?? []).length > 0;
                          return (
                            <button
                              key={d}
                              type="button"
                              onClick={() => {
                                setCursorDate({
                                  year: cursorDate.year,
                                  month: monthNum,
                                  day: d,
                                });
                                setView("day");
                              }}
                              className={`os-focus-ring relative mx-auto flex h-5 w-5 items-center justify-center rounded-full transition-colors ${
                                isToday
                                  ? "os-cal-today font-semibold"
                                  : hasAvail
                                    ? "bg-[var(--fill)] text-[var(--text)] font-medium hover:bg-[var(--fill-hover)]"
                                    : "text-[var(--text-2)] hover:bg-[var(--fill)]"
                              }`}
                            >
                              {d}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
